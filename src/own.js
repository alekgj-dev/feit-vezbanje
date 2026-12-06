/* ---------- Phase 4: own subjects (manual or with AI). Inserted by build.mjs into app.js's block after edit.js.
   Own subjects live in IndexedDB („vezbanje“ › subjects: {id, meta, qs, full, imgs, added, way}); at start they are added to SUBS
   and their data is served through jsonOf (OWNJ), so the rest of the app treats them like built-in ones.
   Subject colors: localStorage['study-colors'] = {id: '#hex'} overrides subject.json for any subject. ---------- */
const OWNJ={},COLKEY='study-colors';
const IDB={p:null,
  open(){return this.p||(this.p=new Promise((ok,no)=>{const r=indexedDB.open('vezbanje',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('subjects'))r.result.createObjectStore('subjects',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
  async run(mode,f){const db=await this.open();return new Promise((ok,no)=>{const tx=db.transaction('subjects',mode),st=tx.objectStore('subjects'),r=f(st);tx.oncomplete=()=>ok(r&&r.result);tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error)})},
  all(){return this.run('readonly',s=>s.getAll())},put(rec){return this.run('readwrite',s=>s.put(rec))},del(id){return this.run('readwrite',s=>s.delete(id))}};
function addOwn(rec){const m=rec.meta;m.own=true;OWNJ['q-'+rec.id]=rec.qs||[];OWNJ['f-'+rec.id]=rec.full||{};OWNJ['i-'+rec.id]=rec.imgs||{};
  const i=SUBS.findIndex(s=>s.id===rec.id);if(i<0)SUBS.push(m);else SUBS[i]=m;delete QC[rec.id];delete QAC[rec.id];delete ORQ[rec.id];applyColors()}
async function loadOwn(){try{if(!window.indexedDB)return;(await IDB.all()).sort((a,b)=>(a.added||0)-(b.added||0)).forEach(addOwn)}catch(e){console.warn('own subjects',e)}applyColors()}
const colorsOf=()=>{try{const o=JSON.parse(localStorage.getItem(COLKEY)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}};
function applyColors(){const o=colorsOf();SUBS.forEach(s=>{if(!s._c0)s._c0=s.color;s.color=o[s.id]||s._c0})}
function setColor(id,hex){const o=colorsOf();const s=SUBS.find(x=>x.id===id);if(!s)return;if(hex===s._c0)delete o[id];else o[id]=hex;LS.set(COLKEY,JSON.stringify(o));applyColors()}
/* 16 swatches; no red/orange/yellow/green (ring levels) */
const PAL16=['#378ADD','#1E5BB8','#4FB3E8','#5E5CE6','#7F77DD','#A65BC8','#8E3FA8','#B07BAC','#D4537E','#E066B0','#17A2B8','#0E8A8A','#8B6F5A','#A0826D','#6B7A8F','#4A4E69'];
function hsl(hex){const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0;
  if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return{h,s:d?d/(1-Math.abs(2*l-1)):0,l}}
const levelLike=hex=>{const{h,s,l}=hsl(hex);return s>.35&&l>.18&&l<.88&&(h<165||h>=350)};
const freeColor=(not)=>PAL16.find(c=>!SUBS.some(s=>s.id!==not&&mySubs().includes(s)&&(s.color||'').toLowerCase()===c.toLowerCase()))||PAL16[0];
function swatchesHTML(cur,attr){return'<div class="wsw" role="group" aria-label="Боја">'+PAL16.map(c=>'<button type="button" class="wcol" '+attr+'="'+c+'" style="background:'+c+'" aria-label="Боја '+c+'" aria-pressed="'+(c.toLowerCase()===(cur||'').toLowerCase())+'"></button>').join('')+
  '<label class="wcust'+(PAL16.some(c=>c.toLowerCase()===(cur||'').toLowerCase())?'':' on')+'"'+(PAL16.some(c=>c.toLowerCase()===(cur||'').toLowerCase())?'':' style="--c:'+cur+'"')+'><i></i>+ Своја боја<input type="color" value="'+esc(cur||'#378ADD')+'" data-'+attr.slice(5)+'c aria-label="Своја боја"></label></div>'}

/* ---------- id from the name (Macedonian Cyrillic → Latin) ---------- */
const TRL={а:'a',б:'b',в:'v',г:'g',д:'d',ѓ:'gj',е:'e',ж:'zh',з:'z',ѕ:'dz',и:'i',ј:'j',к:'k',л:'l',љ:'lj',м:'m',н:'n',њ:'nj',о:'o',п:'p',р:'r',с:'s',т:'t',ќ:'kj',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',џ:'dj',ш:'sh'};
function idOf(name){let s=[...String(name).toLowerCase()].map(c=>TRL[c]??c).join('').normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  if(!/^[a-z]/.test(s))s='p-'+s;s=s.slice(0,16).replace(/-+$/,'')||'predmet';let id=s,k=2;while(SUBS.some(x=>x.id===id))id=s.slice(0,14).replace(/-+$/,'')+'-'+k++;return id}

/* ---------- the wizard ---------- */
let WZ=null;
const WSTEPS=['Основно','Прашања','Провери','Испрати (по желба)'];
function openWizard(){const back=OB?{...OB}:null;OB=null;WZ={step:1,name:'',exam:'испит',color:freeColor(),secs:[],kol:[],math:false,way:'ai',err:'',imp:null,copied:false,back};
  $('#dlg').classList.remove('wide');$('#dlg').classList.add('wiz');paintWiz();if(!$('#dlg').open)$('#dlg').showModal()}
function wzBar(){const at=WZ.step===2&&WZ.imp?3:WZ.step===3?4:WZ.step;return'<div class="wst">'+WSTEPS.map((t,i)=>(i?'<span class="wsep" aria-hidden="true">—</span>':'')+'<span class="wchip'+(i+1===at?' on':i+1<at?' done':'')+'">'+(i+1)+' '+(i===1&&WZ.step>1?'Прашања: '+(WZ.way==='ai'?'со AI':'рачно'):t)+'</span>').join('')+'</div>'}
const wzId=()=>WZ.id||(WZ.id=idOf(WZ.name));
function wzStep1(){const kol=WZ.exam==='колоквиум';
  return wzBar()+'<h2 class="wh">Нов предмет</h2><p class="note" style="margin:0 0 18px">Предметот се чува кај тебе веднаш. Испраќањето за сите е последниот, незадолжителен чекор.</p><div class="wgrid"><div class="wform">'+
    '<label class="wf">Име на предметот<input id="wname" value="'+esc(WZ.name)+'" placeholder="пр. Сигнали и системи" autocomplete="off"></label>'+(WZ.name.trim()?'<p class="note wid">Ознака: <code>'+esc(idOf(WZ.name))+'</code> (напредокот се чува под неа)</p>':'')+
    '<div class="wf">Вид на испит'+segHTML('wexam',[['испит','Испит'],['колоквиум','Колоквиуми']],WZ.exam,'Вид на испит')+'</div>'+
    '<div class="wf">Боја'+swatchesHTML(WZ.color,'data-wcol')+(levelLike(WZ.color)?'<span class="werr">Оваа боја личи на нивоата, избери друга.</span>':'<span class="note">Без црвена, портокалова, жолта и зелена: тие се за нивоата на знаење.</span>')+'</div>'+
    '<div class="wf">Делови (поглавја)<div class="wsecs">'+WZ.secs.map((s,i)=>'<span class="wsec"><span class="wsn" contenteditable="true" spellcheck="false" data-wsn="'+i+'">'+esc(s)+'</span><button type="button" data-wsx="'+i+'" aria-label="Отстрани го делот">×</button></span>').join('')+
      '<span class="wadd"><input id="wsecin" placeholder="+ дел" aria-label="Нов дел" autocomplete="off"></span></div><span class="note">Напиши име и притисни Enter.</span></div>'+
    (kol&&WZ.secs.length?'<div class="wf">Кој дел е за кој колоквиум?<div class="wkols">'+WZ.secs.map((s,i)=>'<div class="wkol"><span>'+esc(s)+'</span>'+segHTML('wk-'+i,[[0,'1. кол.'],[1,'2. кол.']],WZ.kol[i]||0,'Колоквиум за '+s)+'</div>').join('')+'</div></div>':'')+
    '<label class="pck wmath"><input type="checkbox" id="wmath"'+(WZ.math?' checked':'')+'> Има формули (математика)</label></div>'+
    '<div class="wways"><p class="wq">Како ќе ги направиш прашањата?</p>'+[['manual','Аа','Рачно','Пишуваш прашање по прашање во уредувачот: прашање, одговор, клучни точки, формули. Добро за мал предмет или за неколку прашања.'],['ai','AI','Со AI (препорачано)','Ги ставаш сите материјали во една папка, му го даваш нашиот промпт на Claude или Gemini, и го увезуваш готовиот резултат. Апликацијата ти кажува чекор по чекор.']]
      .map(([id,tg,t,x])=>'<button type="button" class="wway" data-wway="'+id+'" aria-pressed="'+(WZ.way===id)+'"><span class="wtag">'+tg+'</span><span><b>'+t+'</b><span>'+x+'</span></span></button>').join('')+
    (WZ.err?'<p class="werr" role="alert">'+esc(WZ.err)+'</p>':'')+'<div class="btns wbtns"><button class="b" data-wiz-cancel>Откажи</button><button class="b pri" data-wnext>Понатаму</button></div></div></div>'}
function wzSubject(){const id=wzId(),kol=WZ.exam==='колоквиум'?[0,1].map(k=>WZ.secs.map((_,i)=>i).filter(i=>(WZ.kol[i]||0)===k)):null;
  return'id: '+id+' · name: '+WZ.name.trim()+' · exam: '+(WZ.exam==='колоквиум'?'колоквиум (2 kolokviumi, then the exam session)':'испит')+' · math: '+WZ.math+'\nsections: '+WZ.secs.map((s,i)=>i+' '+s).join(' · ')+
    (kol&&kol[0].length&&kol[1].length?'\nkolokvium 1 = sections '+kol[0].join(',')+' · kolokvium 2 = sections '+kol[1].join(',')+'  → subject.json "kol": '+JSON.stringify(kol):'')+'\ncolor: '+WZ.color+'\nlanguage: Macedonian (questions and answers), LaTeX $…$ for formulas'}
function wzPrompt(){const P=jsonOf('app-prompt')||{stage:'',export:''},id=wzId();return P.stage+'\n\n'+P.export.replace('{{SUBJECT}}',wzSubject()).split('{{ID}}').join(id)}
function wzKolChip(){if(WZ.exam!=='колоквиум')return'';const g=k=>WZ.secs.map((_,i)=>i).filter(i=>(WZ.kol[i]||0)===k).map(i=>i+1),a=g(0),b=g(1),r=x=>x.length===1?'дел '+x[0]:'делови '+x.join(', ');return a.length&&b.length?'<span class="wpc">К1: '+r(a)+' · К2: '+r(b)+'</span>':''}
const README_URL='https://github.com/alekgj-dev/feit-vezbanje#';
function wzStep2(){const id=wzId(),im=WZ.imp;
  let h=wzBar()+'<h2 class="wh">Направи ги прашањата со AI</h2><div class="wcards">'+
    '<div class="wcard"><p class="wk">ЧЕКОР 1</p><h3>Сите материјали во една папка</h3><p class="note">Симни сè од курсот и стави го во една папка. Потпапките се во ред. PDF, слајдови и слики од хартија работат.</p><pre class="wtree">'+esc(WZ.name.trim()||'Predmet')+'/\n├─ predavanja/      01.pdf … 12.pdf\n├─ zbirka.pdf\n├─ AV/  LV/\n└─ ispiti/          jan-2025.pdf, kol1-2026.jpg</pre><p class="note" style="margin:0">Повеќе минати испити = подобри задачи од типот „По шема“.</p></div>'+
    '<div class="wcard"><p class="wk">ЧЕКОР 2</p><h3>Отвори AI што чита датотеки</h3><p class="note">Треба асистент што може да ја чита папката и да пушта код, на пр. Claude Code или Gemini CLI. Отвори го во таа папка.</p><div class="wmod"><div><span>Математички предмет</span><b>Gemini Neon · high</b></div><div><span>Програмирање / друго</span><b>Claude Opus 5.5 · high</b></div></div><a class="wlink" href="'+README_URL+'студентски-попуст-за-gemini-neon" target="_blank" rel="noopener">Студентски попуст и зошто овие модели</a></div></div>'+
    '<div class="wcard"><div class="wcph"><div><p class="wk">ЧЕКОР 3</p><h3>Залепи го промптот и одговори на прашањата</h3></div><button type="button" class="b pri sm" data-wcopy>'+(WZ.copied?'Копирано':'Копирај промпт')+'</button></div>'+
      '<div class="wpcs"><span class="wpc">Име и id: '+esc(id)+'</span><span class="wpc">'+WZ.secs.length+' '+(WZ.secs.length===1?'дел':'дела')+'</span>'+wzKolChip()+'<span class="wpc">Формат на апликацијата v1</span><span class="wpc">Проверка без build.mjs</span></div>'+
      '<pre class="wpre">You are my study coordinator for a university subject. All course materials are in\nthis folder. Plan and execute Stage 1 (indexing), Stage 2 (exam solving) …\nSUBJECT (filled in by the Vezbanje app, do not change)\n'+esc(wzSubject())+'\nSTAGE 3 — EXPORT FOR THE APP (format v1, spec below) → _Vezbanje/'+esc(id)+'.zip</pre>'+
      '<p class="note" style="margin:10px 0 0">Ова не е PROMPT.md од репото: тука е цел во еден дел, со твоите податоци, форматот и проверката, и завршува со .zip. Трае од 30 мин до неколку часа. <button type="button" class="klink" data-wtxt>Симни го како .txt</button></p></div>'+
    '<div class="wcard"><p class="wk">ЧЕКОР 4</p><h3>Увези го резултатот</h3><div class="wimp"><button type="button" class="wdrop" data-wpick><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/></svg><b>Пушти .zip или папка овде</b><span>subject.json + questions/ + img/</span></button>'+
      '<div class="wres">'+(im?wzResult(im):'<p class="note" style="margin:0">Или <button type="button" class="klink" data-wpick>избери .zip</button> · <button type="button" class="klink" data-wpickdir>избери папка</button></p>')+'</div></div></div>'+
    '<div class="btns wbtns"><button class="b" data-wback>Назад</button><button class="b pri" data-wadd'+(im&&!im.busy&&!im.errors.length?'':' disabled')+'>Додај го предметот</button></div>';
  return h}
function wzResult(im){if(im.busy)return'<p class="note" style="margin:0">Се чита '+esc(im.file)+'…</p>';
  const ok=!im.errors.length,list=(a,n)=>a.slice(0,n).map(x=>'<li>'+esc(x)+'</li>').join('')+(a.length>n?'<li>и уште '+(a.length-n)+'</li>':'');
  return'<div class="wrb '+(ok?'ok':'bad')+'"><b>'+esc(im.file)+(ok?' е во ред':': '+im.errors.length+(im.errors.length===1?' грешка':' грешки'))+'</b>'+
    (im.meta?'<span>'+im.qs.length+' '+(im.meta.math?'задачи':'прашања')+' во '+im.meta.sections.length+' '+(im.meta.sections.length===1?'дел':'дела')+' · '+Object.keys(im.imgs).length+(Object.keys(im.imgs).length===1?' слика':' слики')+'</span>':'')+
    (im.errors.length?'<ul>'+list(im.errors,6)+'</ul>':'')+(im.warns.length?'<span>'+im.warns.length+(im.warns.length===1?' предупредување':' предупредувања')+':</span><ul>'+list(im.warns,4)+'</ul>':'')+
    '<span class="wrl">'+(ok&&im.warns.length?'<button type="button" class="klink" data-wfix>Поправи ги во уредувачот</button>':'')+(im.errors.length||im.warns.length?'<button type="button" class="klink" data-wcopyerr>Копирај ги грешките за AI</button>':'')+'</span></div>'}
function wzStep3(rec){const n=rec.qs.length;return wzBar()+'<div class="wdone"><div class="wok">'+CHK+'</div><h2 class="wh">'+esc(rec.meta.name)+' е додаден</h2><p class="note">'+n+' '+(rec.meta.math?'задачи':'прашања')+' · '+rec.meta.sections.length+' '+(rec.meta.sections.length===1?'дел':'дела')+' · веќе можеш да учиш</p>'+
  '<div class="btns" style="justify-content:center"><button class="b pri" data-wgo>Почни да учиш</button>'+(window.GH&&GH.shareSubject?'<button class="b" data-wshare>Сподели го со сите студенти</button>':'')+'</div><p class="note">Предметот е само во овој прелистувач. '+(window.GH&&GH.shareSubject?'Со „Сподели“ ќе стигне до сите по преглед.':'')+'</p></div>'}
function paintWiz(){if(!WZ)return;const c=$('#dlgc');const y=c.scrollTop;c.innerHTML='<div class="wz">'+(WZ.step===1?wzStep1():WZ.step===2?wzStep2():wzStep3(WZ.rec))+'</div>';c.scrollTop=y;updateSegs()}
function wzCheck(){const n=WZ.name.trim();if(!n)return'Напиши име на предметот.';if(!WZ.secs.length)return'Додај барем еден дел (поглавје).';if(levelLike(WZ.color))return'Оваа боја личи на нивоата, избери друга.';
  if(WZ.exam==='колоквиум'&&WZ.secs.length>1){const a=WZ.secs.filter((_,i)=>!(WZ.kol[i]||0)).length;if(!a||a===WZ.secs.length)return'Секој колоквиум треба да има барем еден дел.'}return''}
function wzMeta(){const kol=WZ.exam==='колоквиум'&&WZ.secs.length>1?[0,1].map(k=>WZ.secs.map((_,i)=>i).filter(i=>(WZ.kol[i]||0)===k)):undefined;
  return{fmt:1,id:wzId(),name:WZ.name.trim(),sections:[...WZ.secs],color:WZ.color,math:WZ.math,exam:WZ.exam==='колоквиум'?{n:'колоквиум',d:'колоквиумот'}:{n:'испит',d:'испитот'},...(kol?{kol}:{})}}
/* the same defaults build.mjs gives a subject.json */
function wzNorm(meta){const r=VALIDATE.validateSubject({dir:meta.id,subject:JSON.stringify(meta),files:[],imgs:[],taken:new Set()});return r.meta}

/* reading a .zip or a folder: {path: Uint8Array} */
async function readZip(file){const buf=new Uint8Array(await file.arrayBuffer());return fflate.unzipSync(buf,{filter:f=>!/(^|\/)(__MACOSX|\.DS_Store)/.test(f.name)})}
async function readDirFiles(list){const out={};for(const f of list){const p=f.webkitRelativePath||f.relPath||f.name;out[p]=new Uint8Array(await f.arrayBuffer())}return out}
function entriesOf(entry,prefix){return new Promise(ok=>{if(entry.isFile)return entry.file(f=>{f.relPath=prefix+entry.name;ok([f])},()=>ok([]));const r=entry.createReader(),all=[];const more=()=>r.readEntries(async es=>{if(!es.length){const fs=await Promise.all(all.map(e=>entriesOf(e,prefix+entry.name+'/')));return ok(fs.flat())}all.push(...es);more()},()=>ok([]));more()})}
const TD=new TextDecoder('utf-8'),b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
function importFiles(map,fname){const paths=Object.keys(map).filter(p=>!p.endsWith('/')),sj=paths.filter(p=>/(^|\/)subject\.json$/.test(p)).sort((a,b)=>a.length-b.length)[0];
  const im={file:fname,errors:[],warns:[],qs:[],imgs:{},full:{},meta:null};
  if(!sj){im.errors.push('Нема subject.json во '+fname+' (треба: subject.json, questions/, img/).');return im}
  const root=sj.slice(0,-'subject.json'.length),rel=p=>p.startsWith(root)?p.slice(root.length):null;
  const files=[],imgs=[];let sheet;
  for(const p of paths){const r=rel(p);if(r===null)continue;
    if(/^questions\/[^/]+\.json$/i.test(r))files.push({name:r.slice(10),text:TD.decode(map[p])});
    else if(/^img\/[^/]+$/i.test(r)){const name=r.slice(4),mime=VALIDATE.IMG_EXT[name.split('.').pop().toLowerCase()];if(mime){imgs.push({name,size:map[p].length});im.imgs[name.replace(/\.png$/,'.webp')]='data:image/'+mime+';base64,'+b64(map[p])}}
    else if(r==='sheet.json')sheet=TD.decode(map[p])}
  const res=VALIDATE.validateSubject({dir:'',subject:TD.decode(map[sj]),files,sheet,imgs,taken:new Set(SUBS.map(s=>s.id)),katex:window.katex});
  const clean=x=>x.replace(/^: /,'').replace(/^\//,'').replace(/^ #/,'#');im.errors=res.errors.map(clean);im.warns=res.warns.filter(x=>x!==': нема прашања').map(clean);
  if(res.meta){im.meta=res.meta;im.qs=res.qs;im.full=res.full;if(!im.meta.color||levelLike(im.meta.color))im.meta.color=WZ.color;if(im.meta.id!==wzId()&&!im.errors.some(x=>x.includes('веќе постои')))im.warns.unshift('id во .zip е „'+im.meta.id+'“ (очекувано „'+wzId()+'“): ќе се користи „'+im.meta.id+'“.');if(!res.qs.length)im.errors.push('Нема ниту едно прашање во questions/.')}
  return im}
async function wzImport(src,name){WZ.imp={busy:true,file:name};paintWiz();
  try{const map=src instanceof File?await readZip(src):await readDirFiles(src);WZ.imp=importFiles(map,name)}catch(e){WZ.imp={file:name,errors:['Не може да се прочита: '+(e&&e.message||e)+'. Дали е .zip?'],warns:[],qs:[],imgs:{},full:{},meta:null}}paintWiz()}
async function wzSave(rec){try{await IDB.put(rec)}catch(e){edToast('Предметот не може да се зачува во прелистувачот ('+(e&&e.message||e)+').');return false}
  addOwn(rec);const mine=lsArr(MYKEY);if(LS.get(MYKEY)!==null&&!mine.includes(rec.id))LS.set(MYKEY,JSON.stringify([...mine,rec.id]));return true}
async function wzAdd(fix){const im=WZ.imp;if(!im||im.busy||im.errors.length||!im.meta)return;const rec={id:im.meta.id,meta:im.meta,qs:im.qs,full:im.full,imgs:im.imgs,added:Date.now(),way:'ai'};
  if(!await wzSave(rec))return;WZ.rec=rec;if(fix){wzFinish(rec.id,'edit');return}WZ.step=3;paintWiz()}
async function wzManual(){const meta=wzNorm(wzMeta()),rec={id:meta.id,meta,qs:[],full:{},imgs:{},added:Date.now(),way:'manual'};if(!await wzSave(rec))return;wzFinish(rec.id,'edit',true)}
/* back to „Предмети и приоритети“ when the wizard was opened from there, else straight into the subject */
function wzFinish(id,to,blank){const back=WZ&&WZ.back;WZ=null;$('#dlg').classList.remove('wiz');const sub=SUBS.find(s=>s.id===id);
  if(back&&!to){OB=back;if(!OB.sel.includes(id))OB.sel=[...OB.sel,id];OB.g[id]=newStage();if(sub.exam.n==='испит')OB.g[id].mode='ses';OB.open=id;paintOnb();return}
  $('#dlg').close();enterSub(sub);if(to==='edit'){show('edit');if(blank)edNew()}else{L.plan=true;show('learn')}scrollTo(0,0)}
function wzCancel(){const back=WZ&&WZ.back;WZ=null;$('#dlg').classList.remove('wiz');if(back){OB=back;paintOnb()}else $('#dlg').close()}
async function delOwn(id){try{await IDB.del(id)}catch(e){}const i=SUBS.findIndex(s=>s.id===id);if(i>=0)SUBS.splice(i,1);['q-','f-','i-'].forEach(k=>delete OWNJ[k+id]);['-state','-edits'].forEach(k=>{try{localStorage.removeItem(id+k)}catch(e){}});
  LS.set(MYKEY,JSON.stringify(lsArr(MYKEY).filter(x=>x!==id)));if(SUB.id===id){const n=mySubs()[0]||SUBS[0];if(n)enterSub(n)}show('home')}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
  if(d.wiz!==undefined){e.preventDefault();return openWizard()}
  if(d.scol){setColor(SUB.id,d.scol);paintBar();return renderSet()}
  if(d.owndel!==undefined){if(Date.now()-(t._arm||0)>4000){t._arm=Date.now();t.textContent='Притисни повторно за потврда';return}return delOwn(SUB.id)}
  if(!WZ)return;
  if(d.wizCancel!==undefined)return wzCancel();
  if(d.wcol){WZ.color=d.wcol;return paintWiz()}
  if(d.wway){WZ.way=d.wway;return paintWiz()}
  if(d.sg==='wexam'){WZ.exam=d.sv;return setTimeout(paintWiz,250)}
  if(d.sg&&d.sg.startsWith('wk-')){WZ.kol[+d.sg.slice(3)]=+d.sv;return}
  if(d.wsx!==undefined){WZ.secs.splice(+d.wsx,1);WZ.kol.splice(+d.wsx,1);return paintWiz()}
  if(d.wnext!==undefined){wzAddSec();WZ.err=wzCheck();WZ.id=null;if(WZ.err)return paintWiz();wzId();if(WZ.way==='manual')return wzManual();WZ.step=2;paintWiz();return $('#dlgc').scrollTo(0,0)}
  if(d.wback!==undefined){WZ.step=1;WZ.err='';return paintWiz()}
  if(d.wcopy!==undefined){const p=wzPrompt();let ok=true;try{await navigator.clipboard.writeText(p)}catch(x){ok=false}if(!ok){dlFile(wzId()+'-prompt.txt',p,'text/plain');edToast('Копирањето не успеа: промптот е симнат како .txt.')}WZ.copied=true;return paintWiz()}
  if(d.wtxt!==undefined)return dlFile(wzId()+'-prompt.txt',wzPrompt(),'text/plain');
  if(d.wpick!==undefined||d.wpickdir!==undefined){const dir=d.wpickdir!==undefined,id=dir?'wdirin':'wzipin';let f=$('#'+id);
    if(!f){f=document.createElement('input');f.type='file';f.id=id;f.hidden=true;if(dir)f.webkitdirectory=true;else f.accept='.zip,application/zip';document.body.appendChild(f);
      f.addEventListener('change',()=>{const fs=[...f.files];f.value='';if(!fs.length||!WZ)return;if(dir)wzImport(fs,(fs[0].webkitRelativePath||'').split('/')[0]||'папка');else wzImport(fs[0],fs[0].name)})}
    f.click();return}
  if(d.wcopyerr!==undefined){const im=WZ.imp,txt='Поправи ги овие проблеми во _Vezbanje/'+((im.meta||{}).id||wzId())+'.zip (прво во JSON-датотеките, па направи го zip-от повторно и пушти ја проверката):\n'+[...im.errors.map(x=>'ГРЕШКА: '+x),...im.warns.map(x=>'Предупредување: '+x)].map(x=>'- '+x).join('\n');try{await navigator.clipboard.writeText(txt);t.textContent='Копирано'}catch(x){dlFile('greski.txt',txt,'text/plain')}return}
  if(d.wfix!==undefined)return wzAdd(true);
  if(d.wadd!==undefined)return wzAdd(false);
  if(d.wgo!==undefined)return wzFinish(WZ.rec.id,WZ.back?null:'learn');
  if(d.wshare!==undefined&&window.GH)return GH.shareSubject(WZ.rec)});
function wzAddSec(){const i=$('#wsecin');if(!i)return;const v=i.value.trim();if(v){WZ.secs.push(v);WZ.kol.push(WZ.kol.length?WZ.kol[WZ.kol.length-1]:0)}i.value=''}
document.addEventListener('keydown',e=>{if(!WZ)return;const t=e.target;if(t.id==='wsecin'&&e.key==='Enter'){e.preventDefault();wzAddSec();paintWiz();const n=$('#wsecin');if(n)n.focus()}
  else if(t.dataset&&t.dataset.wsn!==undefined&&e.key==='Enter'){e.preventDefault();t.blur()}});
document.addEventListener('input',e=>{if(!WZ)return;const t=e.target;if(t.id==='wname'){WZ.name=t.value;WZ.id=null;const p=t.closest('.wform').querySelector('.wid');const v=t.value.trim()?'Ознака: <code>'+esc(idOf(t.value))+'</code> (напредокот се чува под неа)':'';if(p)p.innerHTML=v;else if(v)t.closest('.wf').insertAdjacentHTML('afterend','<p class="note wid">'+v+'</p>')}
  if(t.id==='wmath')WZ.math=t.checked;if(t.dataset.wcolc!==undefined){WZ.color=t.value;clearTimeout(t._d);t._d=setTimeout(paintWiz,150)}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.scolc!==undefined){clearTimeout(t._d);t._d=setTimeout(()=>{if(levelLike(t.value)){edToast('Оваа боја личи на нивоата, избери друга.');return}setColor(SUB.id,t.value);paintBar();renderSet()},250)}});
document.addEventListener('change',e=>{if(!WZ)return;if(e.target.id==='wmath')WZ.math=e.target.checked});
document.addEventListener('focusout',e=>{if(!WZ)return;const t=e.target;if(t.dataset&&t.dataset.wsn!==undefined){const v=t.textContent.replace(/\s+/g,' ').trim(),i=+t.dataset.wsn;if(v)WZ.secs[i]=v;else{WZ.secs.splice(i,1);WZ.kol.splice(i,1)}setTimeout(paintWiz,0)}
  if(t.id==='wsecin'&&t.value.trim()){wzAddSec();setTimeout(paintWiz,0)}});
/* drag a .zip or a folder onto the drop zone */
document.addEventListener('dragover',e=>{if(!WZ||WZ.step!==2)return;const z=e.target.closest&&e.target.closest('.wdrop');if(z){e.preventDefault();z.classList.add('over')}});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('.wdrop');if(z)z.classList.remove('over')});
document.addEventListener('drop',async e=>{if(!WZ||WZ.step!==2)return;const z=e.target.closest&&e.target.closest('.wdrop');if(!z)return;e.preventDefault();z.classList.remove('over');
  const it=[...(e.dataTransfer.items||[])].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);
  if(it.length===1&&it[0].isDirectory){const fs=await entriesOf(it[0],'');return wzImport(fs,it[0].name)}
  const f=e.dataTransfer.files[0];if(f)wzImport(f,f.name)});
document.addEventListener('close',e=>{if(e.target.id==='dlg'){WZ=null;e.target.classList.remove('wiz')}},true);
