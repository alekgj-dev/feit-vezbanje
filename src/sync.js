/* ---------- Phase 6: sync between devices. Inserted by build.mjs at the top of app.js's block (after own.js), so code that runs
   right away must not use app.js's consts ($, LS, jsonOf): they don't exist yet.
   No accounts: a sync code (ЗБОР-ЗБОР-XXXX-XXXX, 56 random bits) is turned into a key with PBKDF2 (200k rounds, so guessing is slow),
   and only the key goes to the Worker (worker/). The data is merged with src/merge.js (MERGE): per card, per setting, per edit.
   localStorage: 'study-sync' = {code, key, dev, last, fresh, join, H: {part: hash the server has}, dv: devices},
                 'study-sync-base' = {item: {h, t}}: the value each item had at the last sync, to know what changed here and when. ---------- */
const CFG=(()=>{try{return JSON.parse(document.getElementById('app-config').textContent)||{}}catch(e){return{}}})(),WURL=String(CFG.worker||'').replace(/\/+$/,''),ONLINE=CFG.online||'https://alekgj-dev.github.io/feit-vezbanje/Vezbanje.html';
const SYK='study-sync',SYB='study-sync-base',SYG=['study-subjects','study-budget','study-budh','study-order','study-hidden','study-colors'];
const SYW=__SYNC_WORDS__;
const SYA='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const syJSON=k=>{try{const o=JSON.parse(localStorage.getItem(k)||'null');return o&&typeof o==='object'?o:null}catch(e){return null}};
let SY=(o=>o&&o.code&&o.key?o:null)(syJSON(SYK)),syBusy=false,syAgain=false,syTm=0,syErr='',syOpen=false;
const sySave=()=>{if(SY)LS.set(SYK,JSON.stringify(SY));else LS.del(SYK)};

function syNewCode(){const b=crypto.getRandomValues(new Uint8Array(7));let s='';
  // 5 bytes = 40 bits = 8 characters of 5 bits
  let bits=0,acc=0;for(const x of b.slice(2)){acc=acc<<8|x;bits+=8;while(bits>=5){bits-=5;s+=SYA[acc>>bits&31]}acc&=(1<<bits)-1}
  return SYW[b[0]]+'-'+SYW[b[1]]+'-'+s.slice(0,4)+'-'+s.slice(4,8)}
const LAT={'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','У':'Y','З':'3'};
// words typed on a Latin keyboard: gradina → ГРАДИНА
const CYR=[['DZH','Џ'],['DŽ','Џ'],['GJ','Ѓ'],['KJ','Ќ'],['LJ','Љ'],['NJ','Њ'],['DZ','Ѕ'],['ZH','Ж'],['CH','Ч'],['SH','Ш'],['Č','Ч'],['Š','Ш'],['Ž','Ж'],['Ǵ','Ѓ'],['Ḱ','Ќ'],['A','А'],['B','Б'],['V','В'],['G','Г'],['D','Д'],['E','Е'],['Z','З'],['I','И'],['J','Ј'],['K','К'],['L','Л'],['M','М'],['N','Н'],['O','О'],['P','П'],['R','Р'],['S','С'],['T','Т'],['U','У'],['F','Ф'],['H','Х'],['C','Ц']];
function syCyr(w){if(!/[A-Z]/.test(w))return w;let o='';for(let i=0;i<w.length;){const m=CYR.find(([l])=>w.startsWith(l,i));if(m){o+=m[1];i+=m[0].length}else{o+=w[i];i++}}return o}
function syNorm(t){const g=String(t||'').toUpperCase().replace(/[\s_–—.]+/g,'-').replace(/[^\p{L}\p{N}-]/gu,'').replace(/-+/g,'-').replace(/^-|-$/g,'').split('-');
  if(g.length===3&&g[2].length===8)g.splice(2,1,g[2].slice(0,4),g[2].slice(4));
  if(g.length!==4)return null;for(const i of[2,3])g[i]=[...g[i]].map(c=>LAT[c]||c).join('');for(const i of[0,1])g[i]=syCyr(g[i]);
  const ok=SYW.includes(g[0])&&SYW.includes(g[1])&&g.slice(2).every(x=>new RegExp('^['+SYA+']{4}$').test(x));return ok?g.join('-'):null}
async function syKeyOf(code){const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('vezbanje-sync-v1'),iterations:200000},k,256);
  return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function syDevName(){const u=navigator.userAgent,os=/iPhone/.test(u)?'iPhone':/iPad/.test(u)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':/Linux/.test(u)?'Linux':'Уред';
  const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone?'почетен екран':/Edg\//.test(u)?'Edge':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'прелистувач';
  return os+' · '+app+(location.protocol==='file:'?' (симнат фајл)':'')}

/* everything this device has, as a sync document (items without time stamps yet) */
const syState=id=>id===SUB.id?S:syJSON(id+'-state');
async function syCollect(){const it={},sj={};let pd={};const put=(k,v)=>{it[k]=v===undefined?null:v};
  for(const k of SYG)put('g:'+k,LS.get(k));
  const ids=new Set(SUBS.map(s=>s.id));
  for(const id of ids){const st=syState(id);
    if(st&&st.v===1){sj[id]=MERGE.subj({cards:st.cards,intros:st.intros,log:st.log,tests:st.tests,tdone:st.tdone,day:st.day,newDone:st.newDone,u:st.u,rs:st.rs},{});for(const[k,v]of Object.entries(st.set||{}))put('s:'+id+':'+k,v)}
    const ed=syJSON(id+'-edits');if(ed)for(const[k,v]of Object.entries(ed)){if(k==='img')for(const[n,u]of Object.entries(v||{}))put('e:'+id+':img:'+n,u);else if(!(k==='new'&&Array.isArray(v)&&!v.length))put('e:'+id+':'+k,v)}}
  try{for(const r of await IDB.all()){const{imgs,...rest}=r;put('o:'+r.id,rest);for(const[n,u]of Object.entries(imgs||{}))put('oi:'+r.id+':'+n,u)}}catch(e){}
  if(window.POMO&&POMO.data){const p=POMO.data();put('p:set',p.set);pd=JSON.parse(JSON.stringify(p.days||{}))}
  return{it,sj,pd}}

/* time stamps: an item that differs from its value at the last sync changed here now */
function syStamp(it){const base=syJSON(SYB)||{},now=Date.now(),out={};
  for(const k of Object.keys(base))if(!(k in it)&&/^(o|oi|e):/.test(k))it[k]=null; // removed here since the last sync
  for(const[k,v]of Object.entries(it)){const h=MERGE.hash(MERGE.J(v)),b=base[k];out[k]={v,t:b?(b.h===h?b.t:now):SY.fresh?now:0}}
  return out}

async function syRun(){if(!SY||!WURL)return;if(syBusy){syAgain=true;return}syBusy=true;clearTimeout(syTm);syPaint();
  const code=SY.code;
  try{const loc=await syCollect(),it=syStamp(loc.it),doc={it,sj:loc.sj,pd:loc.pd,dv:{}};
    if(!SY.dvT||Date.now()-SY.dvT>36e5)doc.dv[SY.dev]={name:syDevName(),t:Date.now()};
    const parts=MERGE.split(doc),have={},send={},H=SY.H||{};
    for(const[p,v]of Object.entries(parts)){const h=MERGE.hash(MERGE.J(v));have[p]=h;if(H[p]!==h)send[p]=v}
    const r=await fetch(WURL+'/sync/'+SY.key+(SY.join?'?join=1':''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({parts:send,have})});
    const j=await r.json().catch(()=>({}));
    if(!SY||SY.code!==code)return; // disconnected or switched meanwhile
    if(!r.ok){const e=new Error(j.error||'Грешка '+r.status);e.status=r.status;throw e}
    await syApply(loc,it,j.parts||{});
    SY.H=j.all||{};SY.last=Date.now();SY.fresh=false;SY.join=false;if(doc.dv[SY.dev])SY.dvT=Date.now();
    const dv=j.parts&&j.parts.dv;if(dv)SY.dv=dv;sySave();syErr='';
    if(Object.keys(parts).some(p=>!(p in SY.H)))syAgain=true} // the server lost something (new database, deleted code): send it again
  catch(e){syErr=navigator.onLine===false||e instanceof TypeError?'offline':e.message||String(e);
    if(SY&&SY.join&&e.status===404){SY=null;sySave();LS.del(SYB);syErr='Нема таков код. Провери дали е точно препишан.'}}
  finally{syBusy=false;syPaint();if(syAgain){syAgain=false;syKick(800)}}}

/* write back what the merge decided; anything changed here meanwhile is kept and goes up next time */
async function syApply(loc,sent,parts){const D=MERGE.join(parts),now=await syCollect(),base=syJSON(SYB)||{};
  const same=(k,v)=>MERGE.J(now.it[k]===undefined?null:now.it[k])===MERGE.J(v);
  for(const[k,x]of Object.entries(sent))base[k]={h:MERGE.hash(MERGE.J(x.v)),t:x.t};
  const setP={},edP={},ownP={},touched=new Set();let pomoSet;
  for(const[k,x]of Object.entries(D.it)){if(!x)continue;const mine=sent[k]?sent[k].v:null;
    if(!same(k,loc.it[k]===undefined?null:loc.it[k]))continue; // edited here during the request
    base[k]={h:MERGE.hash(MERGE.J(x.v)),t:x.t};if(MERGE.J(x.v)===MERGE.J(mine)&&k in loc.it)continue;
    let m;
    if(k.startsWith('g:')){const key=k.slice(2);if(x.v===null)LS.del(key);else LS.set(key,x.v);touched.add('g')}
    else if(m=k.match(/^s:([^:]+):(.+)$/))(setP[m[1]]||(setP[m[1]]={}))[m[2]]=x.v;
    else if(m=k.match(/^e:([^:]+):img:(.+)$/))((edP[m[1]]||(edP[m[1]]={img:{}})).img||(edP[m[1]].img={}))[m[2]]=x.v;
    else if(m=k.match(/^e:([^:]+):(.+)$/))(edP[m[1]]||(edP[m[1]]={img:{}}))[m[2]]=x.v;
    else if(m=k.match(/^oi:([^:]+):(.+)$/))((ownP[m[1]]||(ownP[m[1]]={})).img||(ownP[m[1]].img={}))[m[2]]=x.v;
    else if(m=k.match(/^o:(.+)$/))(ownP[m[1]]||(ownP[m[1]]={})).rec=x.v;
    else if(k==='p:set')pomoSet=x.v}
  LS.set(SYB,JSON.stringify(base));
  // own subjects first, so their progress has somewhere to go
  for(const[id,p]of Object.entries(ownP)){let cur=null;try{cur=(await IDB.all()).find(r=>r.id===id)||null}catch(e){}
    if(p.rec===null){if(cur||SUBS.some(s=>s.id===id&&s.own)){await syDropOwn(id);touched.add('own')}continue}
    const rec=Object.assign({},cur||{},p.rec||{});rec.imgs=Object.assign({},cur&&cur.imgs||{});for(const[n,u]of Object.entries(p.img||{}))if(u===null)delete rec.imgs[n];else rec.imgs[n]=u;
    if(!rec.meta||!rec.id)continue;try{await IDB.put(rec)}catch(e){}addOwn(rec);touched.add('own');if(id===SUB.id)touched.add('cur')}
  for(const id of new Set([...Object.keys(D.sj),...Object.keys(setP)])){
    const st=syState(id)||(id===SUB.id?S:{v:1,cards:{},intros:{},log:{},tests:[],tdone:[],set:{}});
    if(D.sj[id]){const m=MERGE.subj({cards:st.cards,intros:st.intros,log:st.log,tests:st.tests,tdone:st.tdone,day:st.day,newDone:st.newDone,u:st.u,rs:st.rs},D.sj[id]);Object.assign(st,m);if(!m.rs)delete st.rs}
    if(setP[id])st.set=Object.assign(st.set||{},setP[id]);
    st.v=1;if(id===SUB.id){norm();touched.add('cur')}LS.set(id+'-state',JSON.stringify(st))}
  for(const[id,p]of Object.entries(edP)){const o=edGet(id);for(const[k,v]of Object.entries(p)){if(k==='img'){for(const[n,u]of Object.entries(v))if(u===null)delete o.img[n];else o.img[n]=u}else if(v===null)delete o[k];else o[k]=v}
    o.new=Array.isArray(o.new)?o.new:[];edPut(id,o);delete QC[id];delete QAC[id];if(id===SUB.id){edReload();touched.add('cur')}}
  if(pomoSet!==undefined||Object.keys(D.pd).length){if(window.POMO&&POMO.put){const p=POMO.data();POMO.put(pomoSet!==undefined&&pomoSet?pomoSet:p.set,MERGE.merge({pd:p.days},{pd:D.pd}).pd)}}
  if(touched.has('g')||touched.has('own'))applyColors();
  if(touched.size){paintBar();paintBox();if(!(view==='learn'&&L.cur)&&!(view==='test'&&T&&T.phase!=='done'))refresh()}}
async function syDropOwn(id){try{await IDB.del(id)}catch(e){}const i=SUBS.findIndex(s=>s.id===id);if(i>=0)SUBS.splice(i,1);['q-','f-','i-'].forEach(k=>delete OWNJ[k+id]);
  ['-state','-edits'].forEach(k=>LS.del(id+k));if(SUB.id===id){const n=mySubs()[0]||SUBS[0];if(n)enterSub(n)}}

const syOn=()=>!!(SY&&WURL);
function syKick(ms){if(!SY||!WURL)return;clearTimeout(syTm);syTm=setTimeout(syRun,ms)}
function syDirty(){syKick(8000)}
setInterval(()=>{if(SY&&!document.hidden)syRun()},18e4);
addEventListener('online',()=>syKick(500));
document.addEventListener('visibilitychange',()=>{if(SY)syKick(document.hidden?0:800)});

/* connect / disconnect */
async function syConnect(code,fresh){const key=await syKeyOf(code);if(SY&&SY.key===key)return;
  const prev=SY,prevBase=LS.get(SYB);
  SY={code,key,dev:(SY&&SY.dev)||Math.random().toString(36).slice(2,10),fresh:!!fresh,join:!fresh,H:{}};LS.del(SYB);sySave();syErr='';await syRun();
  if(!SY&&prev){SY=prev;sySave();if(prevBase!==null)LS.set(SYB,prevBase);if(syOpen)syOpen.err=syErr;syErr='';syPaint()}} // wrong code: stay on the old one
async function syNew(){const old=SY;const code=syNewCode();if(old&&WURL)fetch(WURL+'/sync/'+old.key,{method:'DELETE'}).catch(()=>{});SY=null;await syConnect(code,true)}
function syOff(){SY=null;sySave();LS.del(SYB);syErr='';syPaint()}

const syAgo=t=>{const s=(Date.now()-t)/1e3;return s<60?'сега':s<3600?'пред '+Math.round(s/60)+' мин':s<864e2?'пред '+Math.round(s/3600)+' ч':'пред '+Math.round(s/864e2)+' дена'};
function syLine(){if(!SY)return'';if(syBusy)return'Се синхронизира…';if(syErr==='offline')return'Без интернет: ќе се спои кога ќе се поврзеш';if(syErr)return'Не успеа: '+syErr;return SY.last?'Синхронизирано '+syAgo(SY.last):'Се поврзува…'}
function syPaint(){paintStatus();if(syOpen)syRender();const n=$('#synn');if(n)n.textContent=syRowNote()}
const syRowNote=()=>!WURL?'Уште не е вклучено: сопственикот на проектот треба да го постави Worker-от (worker/README.md).':SY?syLine()+'.':'Сите предмети, исто на телефон и компјутер, без лозинка и без е-пошта.';
const syRow=()=>srow('Синхронизација меѓу уреди',{id:'synn',t:esc(syRowNote())},WURL?'<button class="b sm" data-syo>'+(SY?'Отвори':'Вклучи')+'</button>':'');

function syQR(text){try{const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';
  return'<svg class="syqr" viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" role="img" aria-label="QR код со кодот за синхронизација"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>'}catch(e){return''}}
const syLink=()=>ONLINE+'#sync='+encodeURIComponent(SY.code);
function syRender(){const el=$('#dlgc');if(!el||!syOpen)return;const dev=SY&&SY.dv?Object.entries(SY.dv).sort((a,b)=>b[1].t-a[1].t):[];
  const state=!SY?'<div class="syc"><h3>Вклучи синхронизација</h3><p class="note">Се прави код што го внесуваш на другиот уред. Нема сметка ни лозинка: кодот е клучот.</p><div class="btns"><button class="b pri" data-synew>Вклучи и направи код</button></div>'+(syErr?'<p class="sybad">'+esc(syErr)+'</p>':'')+'</div>'
    :'<div class="syc"><div class="syst"><i class="'+(syErr?syErr==='offline'?'off':'bad':syBusy?'run':'ok')+'"></i><b>'+esc(syLine())+'</b></div>'+
      '<p class="wk">ТВОЈОТ КОД ЗА СИНХРОНИЗАЦИЈА</p><div class="sycode"><code>'+esc(SY.code)+'</code><button class="b" data-sycopy>Копирај</button></div>'+
      '<p class="sywarn">Кој го има кодот, го гледа и менува твојот напредок. Не го објавувај.</p>'+
      (dev.length?'<div class="sydev">'+dev.map(([id,d])=>'<div><span>'+esc(d.name||'Уред')+'</span><small>'+(id===SY.dev?'овој уред':syAgo(d.t))+'</small></div>').join('')+'</div>':'')+
      '<div class="btns"><button class="b sm" data-synew>Нов код</button><button class="b sm warn" data-syoff>Исклучи синхронизација</button></div></div>';
  const qr=SY?'<b class="syh">Поврзи го телефонот</b><div class="syqrw">'+syQR(syLink())+'<ol><li>Скенирај го кодот со камерата на телефонот.</li><li>Се отвора апликацијата со твојот код, веќе поврзана.</li><li>Додај ја на почетниот екран: Сподели › Додај на почетен екран.</li></ol></div>':'';
  el.innerHTML='<div class="syd"><div class="sytop"><div><h2 class="wh">Синхронизација меѓу уреди</h2><p class="note">Ист напредок на телефон и компјутер, без лозинка и без е-пошта.</p></div><button class="b" data-syx>Затвори</button></div>'+
    '<div class="sygrid">'+state+'<div class="syc">'+qr+'<div class="syoff"><b>Работи и без интернет</b><span>Учиш офлајн, а кога ќе се поврзеш, напредокот се спојува. Ако на двата уреди си ја учел истата картичка, се зема последната оценка.</span></div>'+
    '<label class="wf">Имаш код од друг уред?<span class="syjoin"><input id="syin" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ЗБОР-ЗБОР-XXXX-XXXX" value="'+esc(syOpen.pre||'')+'"><button class="b pri" data-syjoin>Поврзи</button></span></label>'+(SY&&syErr&&syErr!=='offline'?'':syOpen.err?'<p class="sybad">'+esc(syOpen.err)+'</p>':'')+'</div></div>'+
    '<div class="syinfo"><b>Што се синхронизира:</b> напредок по предмет (картички, тестови, план), избраните предмети и редоследот, боите, твоите предмети и измени, поставки за помодоро и минути фокус. Темата и изгледот остануваат по уред.</div></div>'}
function syShow(pre){syOpen={pre:pre||''};const d=$('#dlg');d.className='sy';syRender();if(!d.open)d.showModal()}
document.addEventListener('click',async e=>{const t=e.target.closest('[data-syo],[data-syx],[data-synew],[data-syoff],[data-sycopy],[data-syjoin]');if(!t)return;const d=t.dataset;
  if(d.syo!==undefined)return syShow();
  if(d.syx!==undefined){syOpen=false;$('#dlg').close();return}
  if(d.synew!==undefined){if(SY&&!t.dataset.arm){t.dataset.arm=1;t.textContent='Сигурно? Другите уреди ќе треба нов код';return}t.disabled=true;await syNew();return}
  if(d.syoff!==undefined){if(!t.dataset.arm){t.dataset.arm=1;t.textContent='Притисни повторно: овој уред престанува да се синхронизира';return}syOff();return}
  if(d.sycopy!==undefined){try{await navigator.clipboard.writeText(SY.code);t.textContent='Копирано'}catch(x){t.textContent='Означи и копирај рачно'}return}
  if(d.syjoin!==undefined){const raw=$('#syin').value,c=syNorm(raw);syOpen.pre=raw;if(!c){syOpen.err='Кодот изгледа вака: ТИГАР-ЛАМБА-7Q2K-M9XD.';return syRender()}syOpen.err='';t.disabled=true;t.textContent='Се поврзува…';await syConnect(c,false);syRender()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='syin'){e.preventDefault();$('[data-syjoin]')?.click()}});
document.getElementById('dlg').addEventListener('close',e=>{if(syOpen&&e.target.classList.contains('sy'))syOpen=false});

/* at start: link from the QR (#sync=…) */
async function syInit(){const m=location.hash.match(/^#sync=(.+)$/);
  if(m){history.replaceState(null,'',location.pathname+location.search);const c=syNorm(decodeURIComponent(m[1]));
    if(c&&WURL){if(!SY){await syConnect(c,false);syShow()}else if(SY.code!==c)syShow(c)}}
  if(SY)syRun()}
