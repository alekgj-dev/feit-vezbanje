{
const TK='study-theme',root=document.documentElement,mq=matchMedia('(prefers-color-scheme: dark)');let hostT=root.dataset.theme;
try{if(localStorage.getItem(TK)===null)localStorage.setItem(TK,localStorage.getItem('dv-theme')||'')}catch(e){}
const getT=()=>{try{return localStorage.getItem(TK)||null}catch(e){return null}},setT=v=>{try{localStorage.setItem(TK,v||'')}catch(e){}};
const sysT=()=>hostT==='dark'||hostT==='light'?hostT:(mq.matches?'dark':'light'),effT=()=>getT()||sysT();
const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>';
const MOON='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a.6.6 0 0 0-.8-.7A9.3 9.3 0 1 0 20.9 15.4a.6.6 0 0 0-.7-.8z"/></svg>';
function paintTheme(){const d=effT()==='dark',b=document.getElementById('themeb');if(!b)return;b.innerHTML=d?SUN:MOON;b.setAttribute('aria-label',d?'Светла тема':'Темна тема');b.title=d?'Светла тема':'Темна тема'}
function applyTheme(){const p=getT();if(p)root.dataset.theme=p;else if(hostT)root.dataset.theme=hostT;else delete root.dataset.theme;paintTheme()}
new MutationObserver(()=>{const v=root.dataset.theme,p=getT();if(p&&v!==p){hostT=v;root.dataset.theme=p}else if(!p)hostT=v;paintTheme()}).observe(root,{attributes:true,attributeFilter:['data-theme']});
mq.addEventListener('change',paintTheme);
document.getElementById('themeb').addEventListener('click',()=>{const n=effT()==='dark'?'light':'dark';setT(n===sysT()?null:n);applyTheme()});
applyTheme();
const DAY=864e5,$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const hm=ms=>{const m=Math.round(ms/6e4);return m<60?m+' мин':Math.floor(m/60)+' ч'+(m%60?' '+m%60+' мин':'')};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const KIND={new:'Нови',learning:'Во учење',weak:'Слаби',ok:'Добри',strong:'Цврсти'};
/* ---------- subjects: every subject is data only; progress lives under its own keys (<id>-state, <id>-test) ---------- */
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
/* data of built-in subjects is in <script type=application/json>; own subjects (own.js, IndexedDB) are served from OWNJ */
const jsonOf=id=>{const e=document.getElementById(id);return e?JSON.parse(e.textContent):OWNJ[id]??null};
/* questions = built-in + the student's edits (edit.js); qAllOf keeps deleted ones (_del) so old progress and tests still find them */
const SUBS=jsonOf('app-subjects')||[],QC={},QAC={},qAllOf=id=>QAC[id]||(QAC[id]=qAll(id)),qOf=id=>QC[id]||(QC[id]=qAllOf(id).filter(q=>!q._del));
function qsInto(sub){const allQ=qOf(sub.id);Q={};qAllOf(sub.id).forEach(q=>Q[q.n]=q);D={sections:sub.sections,questions:allQ.filter(q=>!q.examOnly&&!q.intro),intros:allQ.filter(q=>q.intro)}}
let SUB=null,IMGS=null;
const cap=t=>t[0].toUpperCase()+t.slice(1);
/* words that change per subject (exam name, question/task) */
const EXW={'колоквиум':{n:'колоквиум',d:'колоквиумот'},'испит':{n:'испит',d:'испитот'}},exW=(sub,st)=>EXW[((st||{}).set||{}).etype]||sub.exam;
const X={get ex(){return exW(SUB,S).n},get exd(){return exW(SUB,S).d},get Ex(){return cap(exW(SUB,S).n)},get Exd(){return cap(exW(SUB,S).d)},
  get one(){return SUB.items.one},get One(){return cap(SUB.items.one)},get nw(){return SUB.math?'Нова':'Ново'},get its(){return SUB.items.many},get Its(){return cap(SUB.items.many)},
  get def(){return SUB.items.def},get Def(){return cap(SUB.items.def)},get sdef(){return SUB.items.sdef},get each(){return SUB.items.each},get Each(){return cap(SUB.items.each)}};
const LAB={text:{recall:'Кажи го или напиши го одговорот, па провери. Обиди се со дефиниција + клучни точки + пример.',read:'Прочитај го одговорот внимателно. По неколку други картички ќе те прашам да се присетиш.',readPill:'Ново – прочитај',recallPill:'Присети се',readBtn:'Прочитав (Space)',keys:'клучни точки',keysAsk:'Што се сети? Штиклирај ги клучните точки:',keysHave:'Клучни точки што ги имаш:',full:'Целосен одговор',ans:'Точен одговор',hint:'Помош (тип + формула)',hT:'Тип',hR:'Збирка',hF:'Формула'},
  math:{recall:'Реши на хартија, па провери. Ако не знаеш од каде да почнеш, отвори „Помош“.',read:'Следи го решението чекор по чекор. По неколку други картички ќе ти се врати да го решиш самостојно.',readPill:'Ново – решен пример',recallPill:'Реши',readBtn:'Разгледав (Space)',keys:'чекори',keysAsk:'Кои чекори ги имаше точни? Штиклирај ги:',keysHave:'Чекори што ги имаш:',ans:'Решение'}};
/* tracks (optional, per subject): groups of sections, e.g. theory / tasks; a track may override labels */
const trackOf=q=>q&&SUB.tracks?SUB.tracks.find(t=>t.sections.includes(q.s))||null:null;
const lab=(k,q)=>((trackOf(q)||{}).labels||{})[k]??(SUB.labels||{})[k]??(SUB.math?LAB.math[k]:undefined)??LAB.text[k];
/* per-track switches: tryFirst = new cards are solved before the answer is shown; code = the answer box is a code editor */
const trk=(q,k)=>!!((trackOf(q)||{})[k]),newPof=n=>SUB.math||trk(Q[n],'tryFirst')?'recall':'read';
const NQ=()=>D.questions.length,lOf=id=>qOf(id).filter(q=>!q.examOnly&&!q.intro),hasFull=n=>!!(FULL&&FULL[n]);
function setSubject(sub){SUB=sub;qsInto(sub);FULL=jsonOf('f-'+sub.id)||{};IMGS=null;LS.set('study-subject',sub.id);paintBar()}
function paintBar(){const home=view==='home',n=home?'Сите предмети':SUB.name;document.title=n+' · Вежбање';document.getElementById('subn').textContent=n;const d=document.getElementById('subd');d.classList.toggle('hide',home);d.style.background=SUB.color;document.body.classList.toggle('home',home)}
let D=null,Q={},FULL=null,S=null,T=null,L={q:[],cur:null,shown:false,write:false},view='learn',dbDoc=null,DB=null,where='local',CM=null;

function blank(){return{v:1,u:0,cards:{},intros:{},set:{newPerDay:10,exam:'',n:SUB.test.n,min:SUB.test.min,weighted:true,paper:!!SUB.test.paper,etype:'',tmode:'rand',tbp:'',texam:'',gap:3,cram:false,autoNew:true,sideMode:'swipe',pick:null,planned:false,testAll:false,ret:.9,mtests:true,intros:true,capEx:false,start:'',focus:'mix',fsec:-1,mixN:0,ttrack:'mix'},tests:[],day:today(),newDone:0,log:{},tdone:[]}}
function cardOf(n){return S.cards[n]||(S.cards[n]={s:'new',e:2.5,i:0,d:0,st:0,pi:0,r:0,l:0,t:0,g:[]})}
function kind(n){const c=S.cards[n];if(!c||c.s==='new')return'new';if(c.s==='learning')return'learning';const lg=c.g[c.g.length-1]||3;if(lg<=2)return'weak';return(c.S||c.i)>=6||(c.cd===today()&&lg===4)?'strong':'ok'}
/* older saves: add the fields this version uses, give old cards an FSRS stability/difficulty */
function fixCards(st){Object.values(st.cards||{}).forEach(c=>{if(c.S||c.s==='new'||!c.g.length)return;c.S=c.s==='review'?Math.max(1,c.i):W[(c.g[c.g.length-1]||3)-1];c.D=cl(5+(2.5-c.e)*4,1,10)});return st}
function norm(){S.set=Object.assign(blank().set,S.set);S.intros=S.intros||{};S.log=S.log||{};S.tdone=S.tdone||[];S.tests=S.tests||[];
  if(S.set.pick){S.set.pick=S.set.pick.filter(n=>Q[n]&&!Q[n].examOnly&&!Q[n].intro);if(!S.set.pick.length||S.set.pick.length===NQ())S.set.pick=null}
  if(S.set.planned&&!S.set.start)S.set.start=today();
  fixCards(S);applyDrawer()}
const dkey=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const addD=(k,n)=>{const d=new Date(k+'T00:00');d.setDate(d.getDate()+n);return dkey(d)};
const dayAt=n=>new Date(addD(today(),n)+'T00:00').getTime();
function dayLog(k){k=k||today();return S.log[k]||(S.log[k]={ms:0,n:0,ok:0,hd:0,bad:0,nw:0,tq:0})}
function logGrade(g){const d=dayLog();d.n++;if(g>=3)d.ok++;else if(g===2)d.hd++;else d.bad++}
const inPlan=n=>(!S.set.pick||S.set.pick.includes(n))&&inScope(n),PL=()=>D.questions.map(q=>q.n).filter(inPlan),NP=()=>PL().length;
/* focus: study one track (or one section of it) or everything mixed; mixed = n cards of the first track, then one of the others */
const mixN=()=>S.set.mixN||SUB.mix||3,foc=()=>SUB.tracks&&S.set.focus&&S.set.focus!=='mix'?SUB.tracks.find(t=>t.id===S.set.focus)||null:null;
const inFocus=n=>{const q=Q[n],t=foc();if(!q)return false;if(!t)return true;return S.set.fsec>=0&&t.sections.includes(S.set.fsec)?q.s===S.set.fsec:t.sections.includes(q.s)};
const FL=()=>PL().filter(inFocus),mixOn=()=>!!SUB.tracks&&SUB.tracks.length>1&&!foc();
/* intros stay glued to the card they were queued before, so a concept never lands in the other stream after its problem */
function mixOrder(items,key){if(!mixOn())return items;const t0=SUB.tracks[0],A=[],B=[];let pend=[];items.forEach(x=>{const q=Q[key?key(x):x];if(q&&q.intro){pend.push(x);return}(q&&t0.sections.includes(q.s)?A:B).push([...pend,x]);pend=[]});const out=[],m=mixN();while(A.length||B.length){A.splice(0,m).forEach(g=>out.push(...g));if(B.length)out.push(...B.shift())}return out.concat(pend)}
/* tracks with rotate:true: new cards of that track go round-robin over its sections (drill, AV, LV, exam…) instead of section by section */
function rot(a){(SUB.tracks||[]).filter(t=>t.rotate).forEach(t=>{const idx=[],g=new Map();a.forEach((n,i)=>{const q=Q[n];if(q&&t.sections.includes(q.s)){idx.push(i);if(!g.has(q.s))g.set(q.s,[]);g.get(q.s).push(n)}});const gs=[...g.values()],o=[];while(o.length<idx.length)gs.forEach(x=>{if(x.length)o.push(x.shift())});a=a.slice();idx.forEach((i,k)=>{a[i]=o[k]})});return a}
function rollDay(){if(S.day!==today()){S.day=today();S.newDone=0}}

/* ---------- markdown (subset used by the answers) ---------- */
const imgSrc=f=>{f=f.replace(/\.png$/,'.webp');if(!IMGS)IMGS=jsonOf('i-'+SUB.id)||{};return IMGS[f]||edImg(SUB.id,f)||'img/'+f};
/* math (subjects with "math": true): $…$ and $$…$$ are swapped for placeholders before the markdown runs, so | _ * < inside formulas are safe */
const MC=new Map();
function tex(t,disp){const k=(disp?'D':'I')+t;if(!MC.has(k)){let h;try{h=katex.renderToString(t,{displayMode:disp,throwOnError:false,strict:false})}catch(e){h='<code>'+esc(t)+'</code>'}MC.set(k,h)}return MC.get(k)}
const MRX=/```[\s\S]*?```|`[^`\n]*`|\\\$|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
function withMath(src,f){src=String(src??'');if(!(SUB.math||SUB.tex)||!window.katex)return f(src);const st=[];
  const p=src.replace(MRX,(m,d,i)=>{let h;if(d!==undefined)h=tex(d.trim(),true);else if(i!==undefined)h=tex(i.trim(),false);else if(m==='\\$')h='$';else return m;st.push(h);return''+(st.length-1)+''});
  return f(p).replace(/(\d+)/g,(_,i)=>st[i])}
const inl=s=>withMath(s,inl0),md=s=>withMath(s,md0);
const qTl=q=>inl(q.t||q.q),qPl=q=>esc((q.t||q.q).replace(/\$/g,'').replace(/\s+/g,' '));
const qHead=(q,num)=>'<div class="cardq">'+(num?q.n+'. ':'')+qTl(q)+'</div>'+(q.t?'<div class="ans stmt">'+md(q.q)+'</div>':'');
/* src: short citation of where the task comes from; sim: numbers of similar tasks ("more like this") */
const srcHTML=q=>q.src?'<div class="src"><b>Извор</b> '+inl(q.src)+'</div>':'';
const simList=q=>(q.sim||[]).filter(n=>Q[n]&&!Q[n].intro);
const simHTML=(q,learn)=>{const a=simList(q);return a.length?'<div class="sim"><div class="note">Слични задачи</div><div class="tiles">'+a.map(n=>'<button class="tile" data-open="'+n+'"><b class="k-'+kind(n)+'">'+n+'</b><span>'+qTl(Q[n])+'</span></button>').join('')+'</div>'+(learn?'<div class="btns" style="margin-top:8px"><button class="b sm" data-act="simq">Вежбај ги сега (следни во сесијата)</button></div>':'')+'</div>':''};
/* steps: a long task is revealed one sub-part at a time; parts start at headings like "#### (а) …" */
const partsOf=q=>{const out=[];let cur=[];String(q.a).split('\n').forEach(l=>{if(/^#{3,4} \(/.test(l.trim())&&cur.some(x=>/^#{3,4} \(/.test(x.trim()))){out.push(cur.join('\n'));cur=[]}cur.push(l)});out.push(cur.join('\n'));return out};
const partName=p=>{const m=p.match(/^#{3,4} (\([^)]{1,3}\))/m);return m?m[1]:''};
const hintHTML=q=>q.h?'<div class="hint">'+[[lab('hT',q),q.h.type],[lab('hR',q),q.h.ref],[lab('hF',q),q.h.f]].filter(x=>x[1]).map(([a,b])=>'<div><b>'+a+'</b><div>'+md(b)+'</div></div>').join('')+'</div>':'';
/* inline: `code` first (nothing inside it is touched), then **bold** and *italic* (a lone * between spaces stays a star) */
const inl0=s=>esc(s).split(/(`[^`]+`)/).map((p,i)=>i%2?'<code>'+p.slice(1,-1)+'</code>':p.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[\s(„;>])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![*\w])/g,'$1<i>$2</i>')).join('');
function md0(src){const L=src.split('\n');let h='',i=0;
  while(i<L.length){const l=L[i],s=l.trim();let m;
    if(!s){i++;continue}
    if(s.startsWith('```')){const b=[];i++;while(i<L.length&&!L[i].trim().startsWith('```'))b.push(L[i++]);i++;h+='<pre><code>'+esc(b.join('\n'))+'</code></pre>';continue}
    if(s.startsWith('|')){const rows=[];while(i<L.length&&L[i].trim().startsWith('|')){let t=L[i].trim().slice(1);if(t.endsWith('|'))t=t.slice(0,-1);const cells=t.split('|').map(c=>c.trim());if(rows.length&&cells.every(c=>/^:?-+:?$/.test(c))){i++;continue}rows.push(cells);i++}
      h+='<div class="scroll"><table>'+rows.map((r,k)=>'<tr>'+r.map(c=>k?'<td>'+inl0(c)+'</td>':'<th>'+inl0(c)+'</th>').join('')+'</tr>').join('')+'</table></div>';continue}
    if(m=s.match(/^!\[(.*)\]\((.+?)\)$/)){h+='<figure><img loading="lazy" alt="" src="'+esc(imgSrc(m[2]))+'"><figcaption>'+inl0(m[1])+'</figcaption></figure>';i++;continue}
    if(s.startsWith('#### ')){h+='<h5>'+inl0(s.slice(5))+'</h5>';i++;continue}
    if(s.startsWith('### ')){h+='<h4>'+inl0(s.slice(4))+'</h4>';i++;continue}
    if(s.startsWith('## ')){h+='<h3>'+inl0(s.slice(3))+'</h3>';i++;continue}
    if(s.startsWith('> ')){const b=[];while(i<L.length&&L[i].trim().startsWith('> ')){b.push(L[i].trim().slice(2));i++}
      h+='<blockquote'+(/^\*{0,2}Честа грешка/.test(b[0])?' class="err"':'')+'>'+b.map(inl0).join('<br>')+'</blockquote>';continue}
    if(m=l.match(/^(\s*)([-*]|\d+[.)]) (.*)$/)){const lv=m[1].length>=2?' l1':'',mk=/\d/.test(m[2])?m[2].replace(')','.'):'•';h+='<div class="li'+lv+'"><span class="mk">'+esc(mk)+'</span>'+inl0(m[3])+'</div>';i++;continue}
    h+='<p'+(/^\s{2,}/.test(l)?' class="ind"':'')+'>'+inl0(s)+'</p>';i++}
  return h}

/* ---------- scheduler: FSRS-5 memory model (stability S in days, difficulty D 1–10, retrievability R),
   same-day learning steps, and intervals that respect the exam date ---------- */
const W=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621];
const F=19/81,cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const D0=g=>cl(W[4]-Math.exp(W[5]*(g-1))+1,1,10);
const Rt=(t,s)=>Math.pow(1+F*t/s,-.5);
function nextD(d,g){const dp=d+(-W[6]*(g-3))*(10-d)/9;return cl(W[7]*D0(4)+(1-W[7])*dp,1,10)}
function fsrsUp(c,g,now){if(!c.S){c.S=W[g-1];c.D=D0(g);return}
  const t=Math.max(0,(now-c.t)/DAY);
  if(dkey(now)===dkey(c.t||0))c.S=Math.max(.05,c.S*Math.exp(W[17]*(g-3+W[18])));
  else{const R=Rt(t,c.S);
    c.S=g===1?Math.max(.05,Math.min(c.S,W[11]*Math.pow(c.D,-W[12])*(Math.pow(c.S+1,W[13])-1)*Math.exp(W[14]*(1-R))))
      :c.S*(1+Math.exp(W[8])*(11-c.D)*Math.pow(c.S,-W[9])*(Math.exp(W[10]*(1-R))-1)*(g===2?W[15]:1)*(g===4?W[16]:1))}
  c.D=nextD(c.D,g)}
/* days until the next review, `from` days from today: FSRS interval for the target retention;
   if that lands on/after the exam, review the day before instead, unless memory at the exam would still be ≥95% */
function ivlDays(s,from){const r=S.set.ret||.9,i0=Math.max(1,Math.round(s/F*(Math.pow(r,-2)-1))),ex=daysTo(S.set.exam);
  if(ex===null)return i0;const dl=ex-(from||0);if(dl<2||from+i0<ex)return i0;return !S.set.capEx&&Rt(dl,s)>=.95?i0:Math.max(1,dl-1)}
function retr(c,at){if(!c||!c.S)return 0;return Rt(Math.max(0,((at||Date.now())-c.t)/DAY),c.S)}
function sched(c0,g){const c={...c0,g:[...c0.g]},now=Date.now();let gap=0;
  fsrsUp(c,g,now);c.r++;c.t=now;c.g.push(g);if(c.g.length>12)c.g.shift();
  if(c.s!=='review'){
    if(g===1){c.s='learning';c.st=0;c.d=now+60e3;gap=2}
    else if(g===2){c.s='learning';c.d=now+5*60e3;gap=4}
    else if(g===3&&c.st<1){c.s='learning';c.st=1;c.d=now+10*60e3;gap=6}
    else{c.s='review';c.i=ivlDays(c.S,0);c.st=0;c.d=dayAt(c.i)}
    return{c,gap}}
  if(g===1){c.l++;c.s='learning';c.st=0;c.d=now+60e3;return{c,gap:2}}
  c.i=ivlDays(c.S,0);c.d=dayAt(c.i);return{c,gap}}
function ivl(c){if(c.s!=='review'){const m=Math.max(1,Math.round((c.d-Date.now())/6e4));return m<60?m+' мин':Math.round(m/60)+' ч'}const n=Math.max(1,Math.round((c.d-dayAt(0))/DAY)),ex=daysTo(S.set.exam);if(ex!==null&&ex>=0&&n>=ex)return'готово до '+X.ex;return n===1?'утре':n+' дена'}
/* same-day cram: grades move the card later in today's session; a card is done for today after Easy, or Good twice */
const CRAM={1:2,2:5,3:12};
function cramSched(c0,g){const c={...c0,g:[...c0.g]},now=Date.now(),td=today();if(c.cdt!==td){c.cs=0;c.cdt=td}
  fsrsUp(c,g,now);c.r++;c.t=now;c.g.push(g);if(c.g.length>12)c.g.shift();
  if(g===1&&c.s==='review')c.l++;
  if(g===4||(g===3&&c.cs>=1)){c.cs=0;c.cd=td;c.s='review';c.st=0;c.i=ivlDays(c.S,0);c.d=dayAt(c.i);return{c,pos:null}}
  c.cs=g===3?1:0;if(c.s!=='review'||g<3){c.s='learning';c.st=0}c.d=now;return{c,pos:CRAM[g]}}
function cramLabel(c,g){if(g===4||(g===3&&c.cdt===today()&&c.cs>=1))return'готово за денес';return'по ~'+CRAM[g]+' картички'}
/* new questions per day: unseen questions in the plan (plus today's) spread over the days left, last day kept for review */
function newQuota(){const d=S.set.exam?daysTo(S.set.exam):null;if(!S.set.autoNew||d===null||d<0)return S.set.newPerDay;
  const rem=PL().filter(n=>!S.cards[n]||S.cards[n].s==='new').length+S.newDone;return d<=1?rem:Math.ceil(rem/Math.max(1,(d-1)/front()))}
function quotaNote(){const d=S.set.exam?daysTo(S.set.exam):null;if(d===null)return'Постави датум на '+X.exd+' за автоматски број.';if(d<0)return'Датумот е поминат.';
  const rem=PL().filter(n=>!S.cards[n]||S.cards[n].s==='new').length;if(!rem)return'Сите '+X.its+' од планот се започнати: остануваат само повторувања.';
  return d<=1?''+X.Exd+' е '+(d?'утре':'денес')+': сите '+rem+' преостанати '+X.its+' денес (Cram mode).':newQuota()+' на ден: '+rem+' незапочнати'+(S.newDone?' + '+S.newDone+' започнати денес':'')+' '+X.its+', поделени на '+(d-1)+(d-1===1?' ден':' дена')+' (последниот ден е само за повторување).'}
/* Рачно does not catch up after skipped days: say so when the plan can no longer be finished before the exam (Автоматски always fits) */
function behind(){if(S.set.autoNew||S.set.cram)return null;const d=S.set.exam?daysTo(S.set.exam):null;if(d===null||d<2)return null;
  const npd=S.set.newPerDay,rem=PL().filter(n=>!S.cards[n]||S.cards[n].s==='new').length,days=1+Math.ceil(Math.max(0,rem-Math.max(0,npd-S.newDone))/npd);
  return days>d-1?{rem,days:d-1,need:Math.ceil((rem+S.newDone)/(d-1))}:null}
const behindNote=b=>'Остануваат '+b.rem+' незапочнати '+X.its+' и '+b.days+(b.days===1?' ден':' дена')+' за нови: потребни се '+b.need+' на ден, а сега се '+S.set.newPerDay+'.';
const behindBanner=()=>{const b=behind();return b?'<div class="tban lag"><div><b>Нема да стигнеш сè до '+X.exd+'</b><span>'+esc(behindNote(b))+' Препорачано: „Автоматски“ сам го зголемува бројот кога ќе пропуштиш ден.</span></div><button class="b pri sm" data-act="autonew">Вклучи Автоматски</button></div>':''};
const manualNote=()=>{const b=behind();return b?behindNote(b)+' Препорачано: Автоматски.':'Рачно: '+S.set.newPerDay+' нови '+X.its+' на ден. Ако пропуштиш ден, бројот не се зголемува. Препорачано: Автоматски.'};
const doneToday=()=>PL().filter(n=>(S.cards[n]||{}).cd===today()).length;
function weight(n){const c=S.cards[n];if(!c||c.s==='new')return 2.5;const r=retr(c),lg=c.g[c.g.length-1]||3;return .35+3*(1-r)+.6*c.l+((c.D||5)>7?.8:0)+(lg<=2?1:0)}
function pick(k,wt,pool0){const pool=pool0?[...pool0]:S.set.pick&&!S.set.testAll?PL():D.questions.map(q=>q.n),out=[],sc={};
  while(out.length<k&&pool.length){const ws=pool.map(n=>(wt?weight(n):1)*((sc[Q[n].s]||0)>=2?.25:1));let x=Math.random()*ws.reduce((a,b)=>a+b,0),j=0;while(j<ws.length-1&&(x-=ws[j])>0)j++;const n=pool.splice(j,1)[0];out.push(n);sc[Q[n].s]=(sc[Q[n].s]||0)+1}
  return out.sort((a,b)=>a-b)}

/* blueprint = the shape of the real exam: n tasks from each group of sections; exams = complete past exams */
const BPS=()=>SUB.blueprints||[],EXS=()=>SUB.exams||[],finalBP=()=>BPS().find(b=>b.final)||null,bpN=b=>b.slots.reduce((a,x)=>a+(x.n||1),0);
const tmode=()=>S.set.tmode==='bp'&&BPS().length?'bp':S.set.tmode==='exam'&&EXS().length?'exam':'rand';
const curBP=()=>BPS().find(b=>b.id===S.set.tbp)||finalBP()||BPS()[0],curEX=()=>EXS().find(b=>b.id===S.set.texam)||EXS()[0];
function pickBP(b,wt,pool){const out=[],draw=(sl,ns)=>{const c=ns.filter(n=>sl.sections.includes(Q[n].s)&&!out.includes(n));if(!c.length)return false;const ws=c.map(n=>wt?weight(n):1);let x=Math.random()*ws.reduce((a,v)=>a+v,0),j=0;while(j<ws.length-1&&(x-=ws[j])>0)j++;out.push(c[j]);return true};
  b.slots.forEach(sl=>{for(let z=0;z<(sl.n||1);z++)draw(sl,pool)||draw(sl,D.questions.map(q=>q.n))});return out}
/* ---------- scheduled practice tests (testing effect + spacing):
   short tests on seen questions every ~30% of the plan length (2–5 days), a full mock exam the day before ---------- */
const seenPL=()=>PL().filter(n=>S.cards[n]&&S.cards[n].s!=='new');
function testPlan(){const ex=S.set.exam;if(!ex||!S.set.mtests)return[];const st=S.set.start&&S.set.start<=ex?S.set.start:today(),N=Math.round((new Date(ex+'T00:00')-new Date(st+'T00:00'))/DAY);if(N<0)return[];
  const out=[];if(N>=4){const step=cl(Math.round(N*.3),2,5);for(let k=step;k<N-1&&N-1-k>=2;k+=step)out.push({date:addD(st,k),kind:'mid'})}
  out.push({date:N>=1?addD(ex,-1):ex,kind:'final'});return out}
function testSize(t){if(t.kind==='final')return finalBP()?{n:bpN(finalBP()),min:finalBP().min}:{n:S.set.n||SUB.test.n,min:S.set.min||SUB.test.min};const n=Math.min(SUB.test.n,seenPL().length,Math.max(3,Math.round(seenPL().length/4)));return{n,min:Math.max(10,Math.round(n*SUB.test.min/SUB.test.n/5)*5)}}
function dueTest(){const td=today(),due=testPlan().filter(t=>t.date<=td&&!isDone(t));if(!due.length)return null;const t=due[due.length-1],sz=testSize(t);return sz.n?{...t,...sz,missed:t.date<td}:null}
const isDone=t=>S.tdone.includes(t.date+':'+t.kind)||(t.kind==='mid'&&S.tdone.includes(t.date));
const TNAME={mid:'Пробен тест',get final(){return'Завршен пробен '+X.ex}};
/* forecast per day (0 = today … exam): new questions and expected reviews, assuming “Добро” on every review */
function forecast(){const fr=front(),ex=daysTo(S.set.exam),H=ex!==null&&ex>=0?ex:13,out=Array.from({length:H+1},()=>({nw:0,rv:0}));
  const run=(s,d,day,last)=>{let g=0;while(day<=H&&g++<60){out[day].rv++;if(day>last)s=s*(1+Math.exp(W[8])*(11-d)*Math.pow(s,-W[9])*(Math.exp(W[10]*(1-Rt(day-last,s)))-1));d=nextD(d,3);last=day;day+=ivlDays(s,day)}};
  PL().forEach(n=>{const c=S.cards[n];if(!c||c.s==='new')return;if(c.s==='learning'){if(dkey(c.t)!==today())out[0].rv++;return}const due=Math.max(0,Math.round((c.d-dayAt(0))/DAY));run(c.S||1,c.D||5,due,Math.round((c.t-dayAt(0))/DAY))});
  let rem=PL().filter(n=>!S.cards[n]||S.cards[n].s==='new').length;
  for(let k=0;k<=H&&rem>0;k++){let q;if(S.set.cram&&k===0)q=rem;else if(S.set.autoNew&&ex!==null&&ex>=0){const dk=ex-k;q=k===0?Math.max(0,newQuota()-S.newDone):dk<=1?rem:Math.ceil(rem/Math.max(1,(dk-1)/fr))}else q=k===0?Math.max(0,S.set.newPerDay-S.newDone):S.set.newPerDay;
    q=Math.min(rem,q);rem-=q;out[k].nw=q;for(let j=0;j<q;j++){const s=W[2]*Math.exp(W[17]*W[18]);run(s,D0(3),k+ivlDays(s,k),k)}}
  return out}

/* ---------- saving: account (db) when available, browser otherwise ---------- */
let saving=false,pending=false,deb=0;
function save(){S.u=Date.now();try{localStorage.setItem(SUB.id+'-state',JSON.stringify(S))}catch(e){}syDirty();
  if(dbDoc){pending=true;clearTimeout(deb);deb=setTimeout(flush,700)}paintStatus();paintBox()}
async function flush(){if(saving||!pending||!dbDoc)return;saving=true;pending=false;
  try{await dbDoc.set(JSON.parse(JSON.stringify(S)))}catch(e){if(e&&e.code==='unavailable'){pending=true;saving=false;setTimeout(flush,1500+Math.random()*1500);return}dbDoc=null;where='local';paintStatus()}
  saving=false;if(pending)flush()}
function saveTest(){try{T?localStorage.setItem(SUB.id+'-test',JSON.stringify(T)):localStorage.removeItem(SUB.id+'-test')}catch(e){}}
function paintStatus(){$('#status').textContent=view==='edit'&&!syOn()?'Се чува автоматски':syOn()?syLine():where==='db'?'Зачувано на сметката':'Зачувано во прелистувачот';paintHead()}
function paintHead(){if(!D)return;const seen=D.questions.filter(q=>S.cards[q.n]&&S.cards[q.n].s!=='new').length,learned=D.questions.filter(q=>S.cards[q.n]&&S.cards[q.n].s==='review').length;let t='Учење',u='';
  if(view==='learn'&&(!S.set.planned||L.plan)){t='Твој план';u='Датум и обем, па почнуваме.'}
  else if(view==='learn'&&CM){t='Учи сè за денес';u='Готови '+cmDone()+' од '+CM.total}
  else if(view==='learn'&&S.set.cram){u='Cram mode: готови '+doneToday()+' од '+NP()+' · во оваа сесија '+(L.q.length+(L.cur?1:0))}
  else if(view==='learn'){const c=counts(),n=c.nw+c.lr+c.rv;u=n?[c.nw&&c.nw+' нови',c.lr&&c.lr+' во учење',c.rv&&c.rv+' за повторување'].filter(Boolean).join(' · '):'Сè е повторено за сега'}
  if(view==='test'){t=T&&T.kind?TNAME[T.kind]:T&&T.label?T.label:'Пробен тест';u=T&&T.phase==='run'?T.list.length+' '+X.its+' · '+T.min+' минути':T&&T.phase==='review'?'Спореди и оцени':'Случајни '+X.its+', слабите почесто'}
  if(view==='sched'){const d=daysTo(S.set.exam);t='План';u=d===null?'Постави датум на '+X.exd+' за распоред по денови':d<0?'Датумот на '+X.exd+' е поминат':''+X.Ex+' '+dLabel(S.set.exam)+' · '+(d===0?'денес':d===1?'утре':'за '+d+' дена')+' · '+NP()+' '+X.its+' во планот'}
  if(view==='stats'){const ms=Object.values(S.log).reduce((a,l)=>a+l.ms,0),dd=Object.values(S.log).filter(l=>l.ms>=6e4||l.n).length;t='Статистика';u='Научени '+learned+' од '+NQ()+' · видени '+seen+' · '+hm(ms)+' учење во '+dd+(dd===1?' ден':' дена')}
  if(view==='home'){t='Сите предмети';u=dLabel(today())}
  if(view==='edit'){t='Уредување';u='Кликни на текст за да го смениш. Промените се чуваат само во овој прелистувач.'}
  if(view==='set'){t='Поставки';u='Планот, распоредот, тестовите и резервна копија'}
  $('#ttl').textContent=t;$('#sub').textContent=u}

/* ---------- the box of 45 cells ---------- */
function ring(r,p,col){const C=2*Math.PI*r;return'<circle cx="56" cy="56" r="'+r+'" stroke="'+col+'" stroke-opacity=".2"/><circle cx="56" cy="56" r="'+r+'" stroke="'+col+'" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-Math.min(1,p))).toFixed(1)+'"/>'}
function paintSide(){const cs=PL().map(n=>S.cards[n]).filter(Boolean),N=NP(),seen=cs.filter(c=>c.s!=='new').length,learned=cs.filter(c=>c.s==='review').length,t0=new Date(today()+'T00:00').getTime(),done=cs.filter(c=>c.t>=t0).length,c=counts(),cr=S.set.cram,dn=cr?doneToday():done,goal=cr?N:done+c.nw+c.lr+c.rv;
  $('#rings').innerHTML=ringOne(readiness(SUB,S).score,112)+'<div class="leg"><div><b>'+learned+'/'+N+'</b> научени</div><div><b>'+seen+'</b> видени</div><div><b>'+dn+'/'+goal+'</b> '+(cr?'готови денес':'денес')+'</div></div>';
  const wk=D.questions.map(q=>q.n).filter(n=>{const c=S.cards[n];return c&&c.s!=='new'&&(c.l>0||c.g.includes(1)||(c.g[c.g.length-1]||3)<=2)}).sort((a,b)=>weight(b)-weight(a)).slice(0,4);
  $('#weak').innerHTML=wk.length?wk.map(n=>{const e=S.cards[n].g.filter(x=>x===1).length+S.cards[n].l;return'<button class="wl" data-open="'+n+'"><span>'+n+'. '+qTl(Q[n])+'</span><span>'+(e?e+(e===1?' грешка':' грешки'):'тешко')+'</span></button>'}).join(''):'<p class="note" style="margin:0">Сè уште нема слаби '+X.its+'. Тие што ќе ги оцениш „Повторно“ или „Тешко“ ќе се појават тука.</p>'}
function paintBox(){paintSide();$('#box').innerHTML=D.sections.map((s,i)=>'<div class="grp"><span>'+esc(s.replace(/,.*$/,'').replace(/\.\.\.$/,''))+'</span><div class="cells">'+D.questions.filter(q=>q.s===i).map(q=>'<button class="cell k-'+kind(q.n)+'" data-open="'+q.n+'" title="'+q.n+'. '+qPl(q)+'" aria-label="'+X.One+' '+q.n+', '+KIND[kind(q.n)]+'"></button>').join('')+'</div></div>').join('')+
  '<div class="legend">'+Object.entries(KIND).map(([k,v])=>'<span><i class="k-'+k+'"></i>'+v+'</span>').join('')+'</div>';paintHead()}

/* ---------- learn mode ---------- */
function learnLists(){const now=Date.now(),all=FL();
  const lr=all.filter(n=>S.cards[n]&&S.cards[n].s==='learning').sort((a,b)=>S.cards[a].d-S.cards[b].d).filter(n=>S.cards[n].d<=now+30*60e3);
  const rv=all.filter(n=>S.cards[n]&&S.cards[n].s==='review'&&S.cards[n].d<=now).sort((a,b)=>S.cards[a].d-S.cards[b].d);
  const nw=mixOrder(rot(all.filter(n=>!S.cards[n]||S.cards[n].s==='new'))).slice(0,Math.max(0,newQuota()-S.newDone));
  return{lr,rv,nw}}
/* intros come before the first new card they belong to: an intro with "g" (topic) goes before the first card tagged with that topic, one without "g" before the first card of its section */
const introsFor=n=>{const c=Q[n],cg=[].concat(c.g||[]);return D.intros.filter(x=>x.g?cg.includes(x.g):x.s===c.s)};
function pushIntros(q,n,seen){if(S.set.intros===false||!D.intros.length)return;introsFor(n).forEach(x=>{if(!S.intros[x.n]&&!seen.has(x.n)){seen.add(x.n);q.push({n:x.n,p:'intro'})}})}
function buildLearn(){rollDay();const now=Date.now(),all=FL(),isec=new Set();
  if(S.set.cram){const td=today(),nd=all.filter(n=>(S.cards[n]||{}).cd!==td),lg=n=>{const g=S.cards[n].g;return g[g.length-1]||3};
    const r=nd.filter(n=>S.cards[n]&&S.cards[n].s!=='new').sort((a,b)=>lg(a)-lg(b)||weight(b)-weight(a)).map(n=>({n,p:'recall'})),q=[];
    rot(nd.filter(n=>!S.cards[n]||S.cards[n].s==='new')).forEach(n=>{if(r.length)q.push(...r.splice(0,2));pushIntros(q,n,isec);q.push({n,p:newPof(n)})});q.push(...r);
    L.q=mixOrder(q,x=>x.n);L.cur=null;return nextCard()}
  const{lr,rv,nw}=learnLists();
  const q=[...lr.map(n=>({n,p:'recall'}))],r=[...rv.map(n=>({n,p:'recall'}))];
  nw.forEach((n,k)=>{if(r.length)q.push(...r.splice(0,2));pushIntros(q,n,isec);q.push({n,p:newPof(n)})});q.push(...r);
  L.q=mixOrder(q,x=>x.n);L.cur=null;nextCard()}
function nextCard(){if(CM&&!L.q.length)cmAdvance();L.cur=L.q.shift()||null;L.shown=false;L.hint=false;L.hinted=false;L.part=0;L.write=LS.get('study-write-'+SUB.id)==='1';renderLearn();if(view==='learn')scrollTo(0,0)}
function counts(){rollDay();const now=Date.now(),all=FL();return{nw:Math.min(all.filter(n=>!S.cards[n]||S.cards[n].s==='new').length,Math.max(0,newQuota()-S.newDone)),lr:all.filter(n=>S.cards[n]&&S.cards[n].s==='learning').length,rv:all.filter(n=>S.cards[n]&&S.cards[n].s==='review'&&S.cards[n].d<=now).length}}
function keysHTML(q,id){return'<ul class="keys" id="'+id+'">'+q.k.map((k,i)=>'<li><label><input type="checkbox" data-k="'+i+'">'+inl(k)+'</label></li>').join('')+'</ul>'}
const MON=['јануари','февруари','март','април','мај','јуни','јули','август','септември','октомври','ноември','декември'];
const dLabel=d=>d?(+d.slice(8,10))+' '+MON[+d.slice(5,7)-1]+' '+d.slice(0,4):'Избери датум';
function numHTML(id,v,min,max,st){return'<div class="step"><button type="button" data-step="-'+st+'" data-for="'+id+'" aria-label="Помалку">−</button><input id="'+id+'" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="'+st+'" value="'+v+'"><button type="button" data-step="'+st+'" data-for="'+id+'" aria-label="Повеќе">+</button></div>'}
function segHTML(id,opts,v,lab){return'<div class="seg ctl" role="group" aria-label="'+lab+'" id="'+id+'" data-val="'+v+'">'+opts.map(([k,t])=>'<button type="button" data-sg="'+id+'" data-sv="'+k+'" aria-pressed="'+(String(k)===String(v))+'">'+t+'</button>').join('')+'</div>'}
function dateHTML(id,v){return'<button type="button" class="dpb" data-dpo="'+id+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><span id="'+id+'-l">'+dLabel(v)+'</span></button><input type="hidden" id="'+id+'" value="'+esc(v)+'">'}
function setDP(id,v){$('#'+id).value=v;$('#'+id+'-l').textContent=dLabel(v)}
let CAL=null,segRaf=0;
function placeThumb(g){let th=g.querySelector(':scope>.thumb');const fresh=!th;if(fresh){th=document.createElement('span');th.className='thumb';th.setAttribute('aria-hidden','true');g.prepend(th)}
  const b=g.querySelector(':scope>button[aria-selected=true],:scope>button[aria-pressed=true]');if(!b||!b.offsetWidth){th.style.opacity=0;return}
  th.style.opacity=1;th.style.width=b.offsetWidth+'px';th.style.transform='translateX('+b.offsetLeft+'px)';if(fresh)requestAnimationFrame(()=>requestAnimationFrame(()=>th.classList.add('anim')))}
function updateSegs(){document.querySelectorAll('.seg').forEach(placeThumb)}
new MutationObserver(()=>{cancelAnimationFrame(segRaf);segRaf=requestAnimationFrame(updateSegs)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','aria-selected','class']});
addEventListener('resize',updateSegs);document.fonts&&document.fonts.ready.then(updateSegs);
function calClose(){const c=$('#cal');if(c)c.remove();CAL=null}
function calOpen(id,btn){calClose();const v=$('#'+id).value||today();CAL={id,btn,y:+v.slice(0,4),m:+v.slice(5,7)-1};calPaint()}
function calPaint(){const{id,btn,y,m}=CAL,sel=$('#'+id).value,td=today(),first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();let cells='';
  for(let i=0;i<first;i++)cells+='<span></span>';
  for(let d=1;d<=n;d++){const k=y+'-'+pad(m+1)+'-'+pad(d);cells+='<button type="button" data-cd="'+k+'" class="'+(k===sel?'sel ':'')+(k===td?'tdy':'')+'"'+(k===sel?' aria-pressed="true"':'')+'>'+d+'</button>'}
  let c=$('#cal');if(!c){c=document.createElement('div');c.id='cal';c.className='cal';c.setAttribute('role','dialog');c.setAttribute('aria-label','Избери датум');document.body.appendChild(c)}
  c.innerHTML='<div class="calh"><button type="button" data-cm="-1" aria-label="Претходен месец">‹</button><b>'+MON[m][0].toUpperCase()+MON[m].slice(1)+' '+y+'</b><button type="button" data-cm="1" aria-label="Следен месец">›</button></div><div class="calg">'+['По','Вт','Ср','Че','Пе','Са','Не'].map(w=>'<i>'+w+'</i>').join('')+cells+'</div><div class="calf"><button type="button" data-cd="'+td+'">Денес</button><button type="button" data-cd="">Без датум</button></div>';
  const r=btn.getBoundingClientRect();c.style.top=(r.bottom+scrollY+8)+'px';c.style.left=Math.max(8,Math.min(r.left+scrollX,scrollX+innerWidth-c.offsetWidth-8))+'px'}
const DMY=d=>d?d.slice(8,10)+'.'+d.slice(5,7):'';
function daysTo(d){return d?Math.round((new Date(d+'T00:00')-new Date(today()+'T00:00'))/DAY):null}
function comb(n,k){if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r}
function planDefault(k){const out=[],pr=D.questions.some(q=>q.pr),secs=D.sections.map((_,i)=>{const a=D.questions.filter(q=>q.s===i);return(pr?[...a.filter(q=>q.pr!=='B'),...a.filter(q=>q.pr==='B')]:a).map(q=>q.n)});
  const raw=secs.map(a=>a.length*k/NQ()),t=raw.map(Math.floor);let rest=k-t.reduce((a,b)=>a+b,0);raw.map((x,i)=>[x-t[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(rest>0){t[i]++;rest--}});
  secs.forEach((a,i)=>{for(let j=0;j<t[i];j++)out.push(pr?a[j]:a[Math.floor((j+.5)*a.length/t[i])])});return new Set(out)}
let P=null;
/* chance of knowing the exam questions: per blueprint slot when the subject has a blueprint, otherwise m random questions */
function examOdds(sel){const N=NQ(),b=finalBP();let dist=[1],m=0,ex=0;
  if(b){b.slots.forEach(sl=>{const qs=D.questions.filter(q=>sl.sections.includes(q.s)),p=qs.length?qs.filter(q=>sel.has(q.n)).length/qs.length:0;for(let z=0;z<(sl.n||1);z++){m++;ex+=p;const nd=Array(dist.length+1).fill(0);dist.forEach((v,x)=>{nd[x]+=v*(1-p);nd[x+1]+=v*p});dist=nd}})}
  else{m=Math.min(S.set.n||SUB.test.n,N);const k=sel.size;ex=m*k/N;dist=Array.from({length:m+1},(_,j)=>comb(k,j)*comb(N-k,m-j)/comb(N,m))}
  return{m,ex,all:dist[m]||0,atl:(dist[m]||0)+(m?dist[m-1]||0:0)}}
function planSide(on){on=on||(S&&S.set.side===false);$('#layout').classList.toggle('solo',on);$('#side').classList.toggle('hide',on)}
function renderPlan(){const el=$('#v-learn');planSide(true);$('#ttl').textContent='Твој план';$('#sub').textContent='Обем на материјалот, па почнуваме.';
  if(!P)P={sel:new Set(S.set.pick||D.questions.map(q=>q.n))};P.exam=S.set.exam||'';
  el.innerHTML='<div class="panel plan">'+whereHTML()+'<h2>Колку од материјалот сакаш да покриеш?</h2><div class="pct"><input id="ppct" type="range" min="10" max="100" step="5" aria-label="Процент од материјалот"><b id="pout"></b></div><p class="note" id="pstat"></p>'+
    '<details class="qpick"><summary id="psel"></summary><p class="note">'+X.Def+' се избрани рамномерно од сите делови'+(D.questions.some(q=>q.pr)?', прво Priority A, па B':'')+'. Можеш да ги смениш.</p><div id="plist">'+D.sections.map((s,i)=>'<div class="note" style="margin-top:10px">'+esc(s.replace(/,.*$/,''))+'</div>'+D.questions.filter(q=>q.s===i).map(q=>'<label class="pq"><input type="checkbox" data-pn="'+q.n+'"><span>'+q.n+'. '+qTl(q)+(q.pr==='B'?' <small class="note">(B)</small>':'')+'</span></label>').join('')).join('')+'</div></details>'+
    '<div class="psum" id="psum"></div><div class="btns"><button class="b pri" data-act="plango">Започни</button>'+(S.set.planned?'<button class="b" data-act="plancancel">Откажи</button>':'')+'</div></div>';
  $('#ppct').value=Math.round(P.sel.size/NQ()*20)*5;paintPlan()}
function paintPlan(){const k=P.sel.size,d=daysTo(P.exam);
  document.querySelectorAll('#plist input').forEach(i=>i.checked=P.sel.has(+i.dataset.pn));
  $('#pout').textContent=k+' од '+NQ()+' '+X.its+'';$('#psel').textContent=''+X.Its+' во планот: '+k+' · види ги или смени ги';
  const{m,ex,all,atl}=examOdds(P.sel);
  $('#pstat').textContent=k<NQ()?'На '+X.ex+' со '+m+' '+X.its+': просечно ќе знаеш '+ex.toFixed(1).replace('.0','')+' од '+m+'. Шанса да ги знаеш сите '+m+': '+Math.round(all*100)+'%, барем '+(m-1)+': '+Math.round(atl*100)+'%.':'Ги покриваш сите '+X.its+'.';
  let t;if(d===null)t='Без датум: по '+S.set.newPerDay+' нови '+X.its+' на ден, со повторувања во деновите што следат.';
  else if(d<0)t='Тој датум е поминат. Избери нов датум.';
  else if(d<=1)t='<b>Cram mode.</b> Сите '+k+' '+X.its+' денес: прво читаш, па се присетуваш. Слабите се враќаат по неколку картички, сè додека секое не го знаеш со „Лесно“ или двапати „Добро“.'+(d===1?' Утре: пробен тест и само најслабите.':'');
  else{const days=d-1,per=Math.ceil(k/days);t='<b>Распоред за '+d+' дена.</b> По '+per+' нови '+X.its+' на ден '+(days>1?'во првите '+Math.ceil(k/per)+' дена':'денес')+', плус повторувања. Последниот ден само повторување и пробен тест.'+(per>25?' Тоа е многу на ден: размисли за помалку '+X.its+'.':'')}
  $('#psum').innerHTML=t}
function planGo(){const d=daysTo(P.exam);if(d!==null&&d<0)return;const k=P.sel.size;if(!k)return;
  if(S.set.exam!==P.exam||!S.set.start)S.set.start=today();S.set.exam=P.exam;stageDate(P.exam);S.set.pick=k===NQ()?null:[...P.sel].sort((a,b)=>a-b);S.set.cram=d!==null&&d<=1;if(d!==null&&d>1)S.set.newPerDay=Math.max(1,Math.ceil(k/(d-1)));
  S.set.autoNew=true;S.set.planned=true;P=null;L={q:[],cur:null,shown:false,write:false};save();planSide(false);buildLearn()}
function testBanner(){const t=dueTest();if(!t)return'';return'<div class="tban"><div><b>'+(t.kind==='final'?'Задолжително: завршен пробен '+X.ex+'':'Задолжително: пробен тест денес')+'</b><span>'+t.n+' '+X.its+' · '+t.min+' минути'+(t.missed?' · пренесен од '+DMY(t.date):'')+(t.kind==='final'?' · како вистинскиот':' · од веќе виденото')+'</span></div><button class="b pri sm" data-act="stest">Започни тест</button></div>'}
function startDue(){const t=dueTest();if(!t)return;const pool=t.kind==='final'?(S.set.testAll?D.questions.map(q=>q.n):PL()):seenPL();startTest({list:t.kind==='final'&&finalBP()?pickBP(finalBP(),true,pool):pick(t.n,true,pool),min:t.min,kind:t.kind,slot:t.date+':'+t.kind});if(view!=='test')show('test')}
function focusBar(){if(!SUB.tracks)return'';const t=foc();return'<div class="modebar fbar">'+segHTML('lfoc',[['mix','Мешано'],...SUB.tracks.map(x=>[x.id,x.name])],t?t.id:'mix','Фокус')+(t?'<select id="lfsec" aria-label="Дел"><option value="-1">Сите делови</option>'+t.sections.map(i=>'<option value="'+i+'"'+(S.set.fsec===i?' selected':'')+'>'+esc(secS(D.sections[i]))+'</option>').join('')+'</select>':'<span class="note">'+mixN()+' '+esc(SUB.tracks[0].name.toLowerCase())+', па 1 од '+esc(SUB.tracks.slice(1).map(x=>x.name.toLowerCase()).join('/'))+'</span>')+'</div>'}
function renderLearn(){const el=$('#v-learn');if(!S.set.planned||L.plan)return renderPlan();planSide(false);paintHead();if(D)paintSide();
  const ex=daysTo(S.set.exam),side=S.set.side===false?'<button class="b sm pbtn" data-act="toggleside" aria-label="Прикажи панел со напредок"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M14.5 4.5v15"/></svg><span>Панел</span></button>':'';
  if(CM&&!L.cur){el.innerHTML='<div class="panel"><h2>Готово за денес</h2><p>Помина '+CM.total+' картички од сите предмети. Слабите ќе се вратат порано, добрите подоцна.</p><div class="btns"><button class="b pri" data-act="cmend">Сите предмети</button></div></div>';return}
  const head=CM?cmHead(side):'<div class="modebar"><div class="seg" role="group" aria-label="Распоред"><button data-mode="0" aria-pressed="'+!S.set.cram+'">Повеќе дена</button><button data-mode="1" aria-pressed="'+!!S.set.cram+'">Cram mode</button></div><button class="b sm" data-act="plan">'+NP()+' '+X.its+''+(S.set.exam?' · '+X.ex+' '+DMY(S.set.exam):'')+' · промени</button>'+(D.intros.length?'<button class="b sm" data-act="intros">Концепти</button>':'')+(SUB.tables?'<button class="b sm" data-act="tables">Таблици (Φ, t, χ²)</button>':'')+sheetBtn('b sm')+side+'</div>'+focusBar()+testBanner()+behindBanner()+(!S.set.cram&&ex!==null&&ex>=0&&ex<=1?'<p class="note" style="margin:-6px 0 14px">'+X.Exd+' е '+(ex?'утре':'денес')+': „Cram mode“ ќе ти помогне повеќе.</p>':'');
  if(!L.cur&&S.set.cram){el.innerHTML=head+'<div class="panel"><h2>Сите '+NP()+' '+X.its+' се готови за денес</h2><p>'+X.Each+' го знаеше со „Лесно“ или двапати „Добро“. Сега провери се со пробен тест, или помини уште еден круг.</p><div class="btns"><button class="b pri" data-act="tab-test">Пробен тест</button><button class="b" data-act="round">Уште еден круг</button><button class="b" data-act="weak">Вежбај 10 најслаби</button></div></div>';return}
  if(!L.cur){el.innerHTML=head+'<div class="panel"><h2>Готово за сега</h2><p>Нема повеќе картички што се на ред'+(foc()?' во фокусот „'+esc(foc().name)+'“ (смени на „Мешано“ за другите)':'')+'. Картичките што ги знаеш добро ќе се вратат подоцна, а слабите почесто.</p><div class="btns"><button class="b pri" data-act="weak">Вежбај 10 најслаби</button><button class="b" data-act="more">Уште 5 нови '+X.its+'</button><button class="b" data-act="tab-test">Пробен тест</button></div></div>';return}
  const q=Q[L.cur.n],cd=cardOf(q.n),read=L.cur.p==='read',intro=L.cur.p==='intro';
  if(intro){el.innerHTML=head+'<div class="panel"><div class="meta"><span class="pill ipill">Вовед · концепт</span><span>'+esc(D.sections[q.s].replace(/,.*$/,''))+'</span><span>'+(L.q.length+1)+' преостануваат</span></div><div class="cardq">'+qTl(q)+'</div><p class="note">Брз визуелен вовед пред задачите. Ако веќе го знаеш делот, слободно прескокни.</p><div class="ans stmt">'+md(q.q)+'</div>'+(L.shown?'<div class="ans"><h4>Проверка (решение)</h4>'+md(q.a)+'</div>':'<div class="btns"><button class="b" data-act="show">Покажи решение на проверката</button></div>')+'<div class="btns"><button class="b pri" data-act="introok">Сфатив, продолжи (Space)</button><button class="b" data-act="introskipsec">Прескокни воведи за овој дел</button><button class="b sm" data-act="introoff">Исклучи ги сите воведи</button></div></div>';return}
  let h=head+'<div class="panel"><div class="meta"><span class="pill">'+esc(read?lab('readPill',q):cd.s==='new'&&(SUB.math||trk(q,'tryFirst'))?'Ново – реши':lab('recallPill',q))+'</span>'+(SUB.tracks&&SUB.tracks.length>1&&trackOf(q)?'<span class="pill tpill">'+esc(trackOf(q).name)+'</span>':'')+'<span>'+esc(D.sections[q.s].replace(/,.*$/,''))+' · '+X.one+' '+q.n+'</span>'+(CM?'':'<span>'+(L.q.length+1)+' преостануваат</span>')+(cd.r?'<span>повторено '+cd.r+'×</span>':'')+'</div>'+qHead(q,1)+srcHTML(q);
  const code=trk(q,'code'),parts=q.steps&&!read&&!L.shown?partsOf(q):null;
  if(read){h+='<p class="note">'+esc(lab('read',q))+'</p>'+hintHTML(q)+'<div class="ans">'+md(q.a)+'</div><div class="btns"><button class="b pri" data-act="readok">'+esc(lab('readBtn',q))+'</button>'+(hasFull(q.n)?'<button class="b" data-act="full">'+esc(lab('full',q))+'</button>':'')+'</div><div id="fullbox"></div>'+simHTML(q,false)}
  else if(!L.shown){const more=parts&&parts.length>1&&L.part<parts.length-1;
    h+='<p class="note">'+esc(parts&&parts.length>1?'Реши дел по дел: обиди се, па отвори го решението само за тој дел.':lab('recall',q))+'</p>'+(L.hint?hintHTML(q):'')+(parts&&L.part?parts.slice(0,L.part).map(p=>'<div class="ans part">'+md(p)+'</div>').join(''):'')+(L.write?'<textarea id="mine"'+(code?' class="code" spellcheck="false"':'')+' placeholder="'+(code?'Твојот код / решение…':'Мојот одговор…')+'">'+esc(L.draft||'')+'</textarea>':'')+'<div class="btns">'+(q.h?'<button class="b" data-act="hint" aria-expanded="'+!!L.hint+'">'+(L.hint?'Скриј помош':esc(lab('hint',q)))+'</button>':'')+(more?'<button class="b pri" data-act="part">Покажи решение за '+esc(partName(parts[L.part])||'следниот дел')+' (Space)</button><button class="b" data-act="show">Покажи сè</button>':'<button class="b pri" data-act="show">Покажи '+(parts&&L.part?'последниот дел':'одговор')+' (Space)</button>')+(SUB.math?'':'<button class="b" data-act="write">'+(L.write?'Пишувам на хартија':code?'Пишувај код тука':'Пишувај одговор')+'</button>')+'</div>'}
  else{h+=(L.draft?'<div class="note" style="margin-top:6px">Твој одговор:</div><div class="yours'+(code?' code':'')+'">'+esc(L.draft)+'</div>':'')+'<div class="ans">'+md(q.a)+'</div>'+simHTML(q,true)+'<div class="note" style="margin-top:12px">'+esc(lab('keysAsk',q))+(L.hinted?' <span class="note">(користена помош: предлогот е најмногу „Тешко“)</span>':'')+' <span class="score" id="lscore"></span></div>'+keysHTML(q,'lkeys')+
    '<div class="grades">'+[1,2,3,4].map(g=>'<button class="g g'+g+'" data-g="'+g+'">'+['Повторно','Тешко','Добро','Лесно'][g-1]+' ('+g+')<small>'+(S.set.cram?cramLabel(cd,g):ivl(sched(cd,g).c))+'</small></button>').join('')+'</div>'+(hasFull(q.n)?'<div class="btns"><button class="b" data-act="full">'+esc(lab('full',q))+'</button></div><div id="fullbox"></div>':'')}
  el.innerHTML=h+'</div>';if($('#lkeys'))markSug('lkeys','#v-learn .grades')}
function markSug(id,gsel){const box=$('#'+id),all=box.querySelectorAll('input'),on=box.querySelectorAll('input:checked').length,p=all.length?on/all.length:0;let g=p<.4?1:p<.65?2:p<.9?3:4;if(id==='lkeys'&&L.hinted)g=Math.min(g,2);
  document.querySelectorAll(gsel+' .g').forEach(b=>b.classList.toggle('sug',+b.dataset.g===g&&on>0));const sc=box.closest('section,div').querySelector('#'+(id==='lkeys'?'lscore':'s'+id));if(sc)sc.textContent=Math.round(p*100)+'%';return{p,g}}
function gradeLearn(g){const n=L.cur.n,prev=cardOf(n);if(prev.s==='new'){S.newDone++;dayLog().nw++}logGrade(g);if(S.set.cram){const{c,pos}=cramSched(prev,g);S.cards[n]=c;if(pos!=null)L.q.splice(Math.min(pos,L.q.length),0,{n,p:'recall'});L.draft='';save();return nextCard()}
  const{c,gap}=sched(prev,g);S.cards[n]=c;if(c.s==='learning')putBack(gap,n);else if(CM)CM.left.delete(SUB.id+':'+n);L.draft='';save();nextCard()}
async function showFull(n,box){box.innerHTML='<p class="note">Се вчитува целосниот одговор…</p>';try{if(!FULL)FULL=jsonOf('f-'+SUB.id)||{};box.innerHTML='<div class="ans"><h3>'+esc(lab('full',Q[n]))+'</h3>'+md(FULL[n]||(SUB.math?'Нема додаток за оваа задача.':'Нема додаток за ова прашање.'))+'</div>'}catch(e){box.innerHTML='<p class="note">Целосниот одговор не може да се вчита.</p>'}}

/* ---------- test mode ---------- */
function fmt(ms){ms=Math.max(0,ms);const s=Math.round(ms/1e3);return pad(Math.floor(s/60))+':'+pad(s%60)}
let tick=0;
function left(){return T.paused?T.remain:T.endAt-Date.now()}
function setupHTML(){const s=S.set,m=tmode(),modes=[['rand','Случаен'],...(BPS().length?[['bp','По шема']]:[]),...(EXS().length?[['exam','Цел испит']]:[])],fld=(l,c)=>'<div><label>'+l+'</label>'+c+'</div>',sel=(id,arr,v)=>'<select id="'+id+'">'+arr.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===v?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>';
  let h=modes.length>1?'<div style="margin-bottom:16px">'+segHTML('tkind',modes,m,'Вид тест')+'</div>':'',f='';
  const tw=fld('Избор',segHTML('tw',[[1,'Слабите почесто'],[0,'Случајно']],s.weighted?1:0,'Избор')),ta=s.pick?fld(''+X.Its+' од',segHTML('ta',[[0,'Мојот план ('+NP()+')'],[1,'Сите '+NQ()]],s.testAll?1:0,''+X.Its+' од')):'',tp=fld('Одговарам',segHTML('tp',[[0,'Тука'],[1,'На хартија']],s.paper?1:0,'Одговарам'));
  if(m==='rand'){h+='<p style="margin-top:0">Како на '+X.exd+': случајни '+X.its+', ограничено време. '+X.Def+' што ги знаеш слабо се избираат почесто.</p>';f=(SUB.tracks?fld('Од',segHTML('tt',[['mix','Сè'],...SUB.tracks.map(x=>[x.id,x.name])],s.ttrack||'mix','Од')):'')+fld('Број на '+X.its+'',numHTML('tn',s.n||SUB.test.n,1,20,1))+fld('Време (минути)',numHTML('tm',s.min||SUB.test.min,5,240,5))+tw+ta+tp}
  if(m==='bp'){const b=curBP();h+='<p style="margin-top:0">Ист распоред како вистинскиот испит, со случаен избор во секоја група.</p>'+(BPS().length>1?sel('tbp',BPS(),b.id):'<h3>'+esc(b.name)+'</h3>')+'<ol class="slots">'+b.slots.map(x=>'<li>'+esc(x.name)+((x.n||1)>1?' <small>× '+x.n+'</small>':'')+'</li>').join('')+'</ol>';f=fld('Време (минути)',numHTML('tm',b.min,5,240,5))+tw+ta+tp}
  if(m==='exam'){const x=curEX();h+='<p style="margin-top:0">Цел испит, со истите '+X.its+' и истиот редослед.</p><div style="margin-bottom:14px">'+sel('texam',EXS(),x.id)+' <span class="note">'+x.list.length+' '+X.its+'</span></div>';f=fld('Време (минути)',numHTML('tm',x.min,5,240,5))+tp}
  return h+'<div class="row">'+f+'</div><p class="note" id="pace"></p><div class="btns"><button class="b pri" data-act="start">Започни тест</button></div>'}
function renderTest(){const el=$('#v-test');clearInterval(tick);paintHead();
  if(!T||T.phase==='setup'){const s=S.set,last=S.tests.slice(-1)[0],due=dueTest(),nx=testPlan().find(x=>x.date>today()&&!isDone(x));
    el.innerHTML=(due?'<div class="panel" style="margin-bottom:16px"><div class="meta"><span class="pill">Задолжително'+(due.missed?' · пренесено од '+DMY(due.date):' · денес')+'</span></div><h2 style="margin-top:10px">'+TNAME[due.kind]+'</h2><p>'+(due.kind==='final'?due.n+' '+X.its+' за '+due.min+' минути од целиот план, како на '+X.exd+'. Ова е последната проверка пред испитот.':due.n+' '+X.its+' за '+due.min+' минути од '+X.def+' што веќе ги учеше, слабите почесто. Присетувањето под време ги зацврстува подобро од повторното читање.')+'</p><div class="btns"><button class="b pri" data-act="stest">Започни задолжителен тест</button></div></div>':nx?'<p class="note" style="margin:0 0 14px">Следен задолжителен тест: '+dLabel(nx.date)+' ('+(nx.kind==='final'?'завршен пробен '+X.ex+'':'пробен тест')+').</p>':'')+'<div class="panel">'+(due?'<h3>Или сопствен тест</h3>':'')+''+setupHTML()+''+(last?'<p class="note">Последен тест: '+esc(last.date)+' · '+last.pct+'% '+esc(lab('keys'))+' · '+last.used+' мин</p>':'')+'</div>';
    const pc=()=>{const m0=tmode(),n=m0==='bp'?bpN(curBP()):m0==='exam'?curEX().list.length:+$('#tn').value||1,m=+$('#tm').value||1,f1=x=>x.toFixed(1).replace('.0','');$('#pace').textContent='Околу '+f1(m/n)+' минути по '+X.one+'.'+(m0==='rand'?' На '+X.exd+': '+SUB.test.n+' '+X.its+' за '+SUB.test.min+' минути ≈ '+f1(SUB.test.min/SUB.test.n)+' мин по '+X.one+'.':'')};pc();if($('#tn'))$('#tn').oninput=pc;$('#tm').oninput=pc;return}
  if(T.phase==='run'){const per=T.min*6e4/T.list.length;
    el.innerHTML='<div class="clockbar"><div class="clockrow"><span class="clock" id="clk"></span><span class="note" id="pacenow"></span><span style="margin-left:auto" class="btns">'+(SUB.tables?'<button class="b" data-act="tables">Таблици (Φ, t, χ²)</button>':'')+sheetBtn('b')+'<button class="b" data-act="pause">'+(T.paused?'Продолжи':'Пауза')+'</button><button class="b" data-act="minus">−5 мин</button><button class="b" data-act="plus">+5 мин</button><button class="b pri" data-act="submit">Предај</button></span></div><div class="track" id="trk"><div></div></div><div id="up"></div></div><div class="qlist">'+
      T.list.map((n,i)=>'<div class="panel"><div class="meta"><span class="pill">'+(i+1)+' / '+T.list.length+'</span><span>'+X.One+' '+n+'</span></div>'+qHead(Q[n])+''+(T.paper?'<p class="note">Одговори на хартија.</p>':'<textarea data-ta="'+n+'"'+(trk(Q[n],'code')?' class="code" spellcheck="false"':'')+' placeholder="Одговор…">'+esc(T.ans[n]||'')+'</textarea>')+'</div>').join('')+'</div>';
    const paint=()=>{const l=left(),tot=T.min*6e4,c=$('#clk');if(!c)return;c.textContent=fmt(l);c.classList.toggle('late',l<10*6e4);$('#trk').classList.toggle('late',l<10*6e4);$('#trk div').style.width=Math.max(0,l/tot*100)+'%';
      $('#pacenow').textContent='Поминато '+fmt(tot-l)+' · цел ~'+Math.round(per/6e4)+' мин по '+X.one+''+(T.paused?' · паузирано':'');$('#up').innerHTML=l<=0?'<div class="banner">Времето истече. Заврши ја реченицата и предај.</div>':''};
    paint();tick=setInterval(paint,500);return}
  if(T.phase==='review'){const done=T.list.filter(n=>T.gr[n]).length;
    el.innerHTML='<div class="panel" style="margin-bottom:14px"><h2>Провери ги одговорите</h2><p>За '+X.each+': спореди со точниот одговор, штиклирај што имаш точно и избери оценка. Оценката одлучува колку често '+X.sdef+' ќе се враќа.</p><p class="note">Искористено време: '+T.used+' мин · оценети '+done+' од '+T.list.length+'</p>'+(SUB.tables||SUB.sheet?'<div class="btns">'+(SUB.tables?'<button class="b sm" data-act="tables">Таблици (Φ, t, χ²)</button>':'')+sheetBtn('b sm')+'</div>':'')+'</div><div class="qlist">'+
      T.list.map((n,i)=>{const q=Q[n],g=T.gr[n];return'<div class="panel" id="rv'+n+'"><div class="meta"><span class="pill">'+(i+1)+' / '+T.list.length+'</span><span>'+X.One+' '+n+'</span>'+(g?'<span class="pill">Оценето: '+['Повторно','Тешко','Добро','Лесно'][g-1]+'</span>':'')+'</div>'+qHead(q)+'<div class="two"><div><div class="note">Твој одговор</div><div class="yours">'+(T.paper?'Одговорено на хартија.':esc(T.ans[n]||'(празно)'))+'</div><div class="note" style="margin-top:12px">'+esc(lab('keysHave',q))+' <span class="score" id="sk'+n+'"></span></div>'+keysHTML(q,'k'+n)+'</div><div><div class="note">'+esc(lab('ans',q))+'</div>'+srcHTML(q)+hintHTML(q)+'<div class="ans" style="border:0;margin:0;padding:0">'+md(q.a)+'</div>'+simHTML(q,false)+(hasFull(n)?'<div class="btns"><button class="b" data-full="'+n+'">'+esc(lab('full',q))+'</button></div><div id="fb'+n+'"></div>':'')+'</div></div><div class="grades" data-q="'+n+'">'+[1,2,3,4].map(x=>'<button class="g g'+x+(g===x?' sug':'')+'" data-tg="'+x+'" data-n="'+n+'">'+['Повторно','Тешко','Добро','Лесно'][x-1]+'</button>').join('')+'</div></div>'}).join('')+
      '</div><div class="btns"><button class="b pri" data-act="finish"'+(done<T.list.length?' disabled style="opacity:.5"':'')+'>Заврши и зачувај</button><button class="b warn" data-act="drop">Откажи тест</button></div>';
    T.list.forEach(n=>{const ch=T.ck[n]||[];document.querySelectorAll('#k'+n+' input').forEach(i=>{i.checked=ch.includes(+i.dataset.k)});tscore(n)});return}
  if(T.phase==='done'){const r=S.tests.slice(-1)[0];el.innerHTML='<div class="panel"><h2>'+(r.kind?TNAME[r.kind]+': готово':'Тестот е зачуван')+'</h2><div class="stats"><div class="stat"><div class="big">'+r.pct+'%</div>'+esc(lab('keys'))+'</div><div class="stat"><div class="big">'+r.used+'</div>минути</div><div class="stat"><div class="big">'+r.list.length+'</div>'+X.its+'</div></div><p>'+X.Def+' што ги оцени „Повторно“ или „Тешко“ ќе се појавуваат почесто во учењето и во следните тестови.</p><div class="btns"><button class="b pri" data-act="new">Нов тест</button><button class="b" data-act="tab-learn">Кон учење</button></div></div>'}}
function tscore(n){const box=$('#k'+n);if(!box)return;const all=box.querySelectorAll('input'),on=[...box.querySelectorAll('input:checked')].map(i=>+i.dataset.k);T.ck[n]=on;const p=all.length?on.length/all.length:0;$('#sk'+n).textContent=Math.round(p*100)+'%';
  if(!T.gr[n]){const g=p<.4?1:p<.65?2:p<.9?3:4;document.querySelectorAll('#rv'+n+' .g').forEach(b=>b.classList.toggle('sug',+b.dataset.tg===g&&on.length>0))}}
function startTest(o){if(!o){const m=tmode(),min=Math.min(240,Math.max(5,+$('#tm').value||SUB.test.min));Object.assign(S.set,{weighted:$('#tw')?$('#tw').dataset.val==='1':S.set.weighted,paper:$('#tp').dataset.val==='1',testAll:$('#ta')?$('#ta').dataset.val==='1':S.set.testAll,ttrack:$('#tt')?$('#tt').dataset.val:S.set.ttrack});save();
    if(m==='bp')o={list:pickBP(curBP(),S.set.weighted,S.set.pick&&!S.set.testAll?PL():D.questions.map(q=>q.n)),min,label:curBP().name};
    else if(m==='exam')o={list:[...curEX().list],min,label:curEX().name};
    else{const tk=SUB.tracks&&S.set.ttrack!=='mix'?SUB.tracks.find(x=>x.id===S.set.ttrack):null,base=S.set.pick&&!S.set.testAll?PL():D.questions.map(q=>q.n);o={list:pick(Math.min(20,Math.max(1,+$('#tn').value||SUB.test.n)),S.set.weighted,tk?base.filter(n=>tk.sections.includes(Q[n].s)):undefined),min}}}
  if(o.slot&&$('#tp'))S.set.paper=$('#tp').dataset.val==='1';
  T={phase:'run',list:o.list,min:o.min,kind:o.kind||null,label:o.label||'',slot:o.slot||null,endAt:Date.now()+o.min*6e4,paused:false,remain:0,start:Date.now(),paper:S.set.paper,ans:{},ck:{},gr:{}};saveTest();renderTest();scrollTo(0,0)}
function finishTest(){let tp=0;T.list.forEach(n=>{const{c}=sched(cardOf(n),T.gr[n]);S.cards[n]=c;logGrade(T.gr[n]);const k=Q[n].k.length;tp+=k?(T.ck[n]||[]).length/k:0});dayLog().tq+=T.list.length;
  if(T.slot){const sd=T.slot.slice(0,10);testPlan().forEach(x=>{if(x.date<=sd&&!isDone(x)&&(x.kind==='mid'||x.date+':'+x.kind===T.slot))S.tdone.push(x.date+':'+x.kind)});if(!S.tdone.includes(T.slot))S.tdone.push(T.slot)}
  S.tests.push({date:today(),list:T.list,pct:Math.round(tp/T.list.length*100),used:T.used,min:T.min,kind:T.kind||'',label:T.label||'',gr:T.list.map(n=>T.gr[n])});if(S.tests.length>60)S.tests.shift();save();T.phase='done';saveTest();renderTest()}

/* ---------- plan calendar ---------- */
let SEL=null;
const WD=['По','Вт','Ср','Че','Пе','Са','Не'];
const estMin=(nw,rv)=>Math.round(nw*4+rv*1.5);
function renderSched(){const el=$('#v-sched'),td=today(),ex=S.set.exam,dx=daysTo(ex),fc=forecast(),tp=testPlan(),tmap={};tp.forEach(t=>tmap[t.date]=t);
  const hasEx=dx!==null&&dx>=0,from=[S.set.start||td,td,...Object.keys(S.log)].filter(k=>k>=addD(td,-27)).sort()[0],to=hasEx?ex:addD(td,fc.length-1);
    if(!SEL||SEL<from||SEL>to)SEL=td;
  const tod=fc[0]||{nw:0,rv:0},due=dueTest(),done=tp.filter(t=>isDone(t)).length;
  let h='<div class="panel etp"><div><h3>'+X.Ex+(S.set.exam?' на '+dLabel(S.set.exam):' без датум')+'</h3><p class="note">Видот ги менува текстовите и завршниот тест. Напредокот останува.</p></div>'+etypeHTML('etp1')+'</div><div class="stats"><div class="stat"><div class="big">'+(S.set.cram?NP()-doneToday():tod.nw+tod.rv)+'</div>'+(S.set.cram?''+X.its+' денес (Cram)':'картички денес · '+tod.nw+' нови')+'</div><div class="stat"><div class="big">≈'+hm(estMin(S.set.cram?NP()-doneToday():tod.nw,S.set.cram?0:tod.rv)*6e4+(due?due.min*6e4:0))+'</div>денес'+(due?' со тест':'')+'</div><div class="stat"><div class="big">'+done+'/'+tp.length+'</div>задолжителни тестови</div><div class="stat"><div class="big">'+(hasEx?dx:'–')+'</div>'+(hasEx?(dx===1?'ден до '+X.ex+'':'дена до '+X.ex+''):'нема датум')+'</div></div>';
  if(!hasEx)h+='<div class="tban"><div><b>Нема датум на '+X.exd+'</b><span>Со датум, новите '+X.its+', повторувањата и задолжителните тестови се распоредуваат до испитот.</span></div><button class="b pri sm" data-act="kade">Постави датум</button></div>';
  const ws=addD(from,-((new Date(from+'T00:00').getDay()+6)%7)),rng=MON[+from.slice(5,7)-1]===MON[+to.slice(5,7)-1]?MON[+to.slice(5,7)-1]:MON[+from.slice(5,7)-1]+' – '+MON[+to.slice(5,7)-1];let c='';
  for(let k=ws,g=0;g<400&&(k<=to||(new Date(k+'T00:00').getDay()+6)%7);k=addD(k,1),g++){const d=+k.slice(8),off=daysTo(k),inR=k>=from&&k<=to,lg=S.log[k],t=tmap[k],isEx=k===ex,lab=d===1||k===ws?d+' '+MON[+k.slice(5,7)-1].slice(0,3):d;
      if(!inR){c+='<span class="dc out"><b>'+lab+'</b></span>';continue}
      let body='';
      if(off<0){if(lg&&(lg.ms>=6e4||lg.n))body+='<span class="did">✓ '+Math.max(1,Math.round(lg.ms/6e4))+'<span class="w"> мин</span></span>'}
      else if(!isEx&&fc[off]){const f=fc[off];if(S.set.cram&&off===0)body+='<span class="nw">'+(NP()-doneToday())+'<span class="w"> '+X.its+'</span></span>';else{if(f.nw)body+='<span class="nw">+'+f.nw+'<span class="w"> нови</span></span>';if(f.rv)body+='<span class="rv">↻ '+f.rv+'</span>'}
        if(off===0&&lg&&lg.ms>=6e4)body+='<span class="did">✓ '+Math.round(lg.ms/6e4)+'<span class="w"> мин</span></span>'}
      if(t){const ok=isDone(t);body+='<em class="'+(ok?'ok':'')+(t.kind==='final'?' fin':'')+'">'+(ok?'✓ ':'')+(t.kind==='final'?'<span class="w">Финален тест</span><span class="s">Тест</span>':'<span class="w">Тест</span><span class="s">Тест</span>')+'</em>'}
      if(isEx)body+='<em><span class="w">'+X.Ex+'</span><span class="s">Испит</span></em>';
      c+='<button type="button" class="dc'+(off<0?' past':'')+(k===td?' tdy':'')+(isEx?' exam':'')+(k===SEL&&!isEx?' sel':'')+'" data-day="'+k+'" aria-pressed="'+(k===SEL)+'" aria-label="'+esc(dLabel(k))+'"><b>'+lab+'</b>'+body+'</button>'}
  h+='<div class="panel"><div class="mh">'+rng[0].toUpperCase()+rng.slice(1)+' '+to.slice(0,4)+'</div><div class="mg">'+WD.map(w=>'<i>'+w+'</i>').join('')+c+'</div>';
  h+='<div class="calleg"><span><b>+5 нови</b> нови '+X.its+'</span><span>↻ 8 повторувања (проценка)</span><span>✓ 25 мин учено</span><span>Тест: задолжителен пробен тест (портокалово: завршен)</span><span>Црвено: '+X.ex+'</span></div></div>';
  h+='<div class="panel dd" style="margin-top:16px">'+dayDetail(SEL,fc,tmap)+'</div>';
  h+='<div class="panel" style="margin-top:16px"><h3>Како е направен распоредот</h3><p class="note" style="margin:0 0 8px">Повторувањата ги закажува <b>FSRS-5</b>, модел на меморија трениран на стотици милиони повторувања: за '+X.each+' ја проценува стабилноста и тежината, и го враќа кога веројатноста да се сетиш ќе падне на '+Math.round((S.set.ret||.9)*100)+'%. Пред '+X.exd+' '+X.each+' се повторува барем уште еднаш, освен ако меморијата ќе остане над 95%.</p><p class="note" style="margin:0">Задолжителните тестови користат <b>ефект на тестирање</b>: присетувањето под време памети подобро од повторно читање. Размакот меѓу тестовите е околу 30% од времето до испитот, а денот пред испитот е целосен пробен '+X.ex+' ('+testSize({kind:'final'}).n+' '+X.its+', '+testSize({kind:'final'}).min+' мин).</p></div>';
  el.innerHTML=h}
function dayDetail(k,fc,tmap){const td=today(),off=daysTo(k),lg=S.log[k],t=tmap[k],tests=S.tests.filter(x=>x.date===k);let h='<h3>'+dLabel(k)+(k===td?' · денес':'')+'</h3>';
  if(k===S.set.exam)return h+'<p style="margin:0">'+X.Ex+'. Претходниот ден е само за повторување и завршниот пробен тест. Наспиј се: сонот ја зацврстува меморијата.</p>';
  const rows=[];
  if(off>=0&&fc[off]){const f=fc[off],nw=S.set.cram&&off===0?NP()-doneToday():f.nw,rv=S.set.cram&&off===0?0:f.rv;rows.push(['Нови '+X.its+'',nw||'–'],['Повторувања (проценка)',rv||'–']);if(t){const sz=testSize(t);rows.push([TNAME[t.kind],isDone(t)?'готово':sz.n?sz.n+' '+X.its+' · '+sz.min+' мин':'кога ќе имаш видени '+X.its+''])}rows.push(['Време (проценка)','≈ '+hm((estMin(nw,rv)+(t&&!isDone(t)?testSize(t).min:0))*6e4)])}
  if(lg&&(lg.ms||lg.n)){rows.push(['Учено',hm(lg.ms)],['Оценки',lg.n?lg.ok+' точни · '+lg.hd+' тешки · '+lg.bad+' грешни':'–'],['Нови прочитани',lg.nw||'–'])}
  else if(off<0)rows.push(['Учено','нема запис за овој ден']);
  tests.forEach(x=>rows.push([x.kind?TNAME[x.kind]:'Пробен тест',x.list.length+' '+X.its+' · '+x.pct+'% '+esc(lab('keys'))+' · '+x.used+' мин']));
  if(off<0&&t&&!isDone(t))rows.push([TNAME[t.kind],'пропуштен: се пренесува на денес']);
  h+='<dl class="dl">'+rows.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>';
  if(k===td)h+='<div class="btns"><button class="b pri" data-act="tab-learn">Кон учење</button>'+(dueTest()?'<button class="b" data-act="stest">Започни тест</button>':'')+'</div>';
  return h}

/* ---------- readiness: question = memory now (FSRS) × last grades, unseen = 0; section = mean;
   subject = sections weighted by the exam blueprint (or by size), blended 70/30 with the last 3 tests × coverage ---------- */
const GV=[0,0,.5,.85,1],GWT=[.5,.3,.2];
const gq=g=>{let a=0,t=0;g.slice(-3).reverse().forEach((x,i)=>{a+=GWT[i]*GV[x];t+=GWT[i]});return t?a/t:0};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function secWeights(sub){const sw=sub.sectionWeights;if(Array.isArray(sw)&&sw.length===sub.sections.length){const t=sw.reduce((a,x)=>a+x,0)||1;return sw.map(x=>x/t)}const qs=lOf(sub.id),size=sub.sections.map((_,i)=>qs.filter(q=>q.s===i).length),b=(sub.blueprints||[]).find(x=>x.final)||(sub.blueprints||[])[0],w=sub.sections.map(()=>0);
  if(b)b.slots.forEach(sl=>{const t=sl.sections.reduce((a,i)=>a+size[i],0);if(t)sl.sections.forEach(i=>w[i]+=(sl.n||1)*size[i]/t)});
  const u=w.some(x=>x>0)?w:size,t=u.reduce((a,x)=>a+x,0)||1;return u.map(x=>x/t)}
function readiness(sub,st){const qs=lOf(sub.id),C=st.cards||{},w=secWeights(sub);
  const secs=sub.sections.map((name,i)=>{const items=qs.filter(q=>q.s===i).map(q=>{const c=C[q.n],seen=!!c&&c.s!=='new',r=seen?retr(c):0,k=seen?gq(c.g||[]):0;return{n:q.n,seen,r,k,m:r*k}}),sn=items.filter(x=>x.seen);
    return{i,name,w:w[i],items,n:items.length,seen:sn.length,m:avg(items.map(x=>x.m)),cov:items.length?sn.length/items.length:0,acc:sn.length?avg(sn.map(x=>x.k)):null,mem:sn.length?avg(sn.map(x=>x.r)):null}}).filter(x=>x.n);
  const K=secs.reduce((a,x)=>a+x.w*x.m,0),cov=secs.reduce((a,x)=>a+x.w*x.cov,0),ts=(st.tests||[]).slice(-3),test=ts.length?avg(ts.map(t=>t.pct))/100:null,all=secs.flatMap(x=>x.items).filter(x=>x.seen);
  return{score:K,cov,test,nt:ts.length,acc:all.length?avg(all.map(x=>x.k)):null,mem:all.length?avg(all.map(x=>x.r)):null,secs,seen:all.length,n:qs.length}}
function stateOf(id){if(S&&SUB&&id===SUB.id)return S;try{const o=JSON.parse(LS.get(id+'-state')||'null');if(o&&o.v===1)return fixCards(o)}catch(e){}return{cards:{},tests:[],set:{}}}
const pct=x=>x===null?'–':Math.round(x*100)+'%',lvl=p=>{const x=Math.round(p*100);return x>=80?4:x>=60?3:x>=40?2:x>0?1:0},rcol=p=>['var(--grey)','var(--red)','var(--orange)','var(--yellow)','var(--green)'][lvl(p)],rlab=p=>['не е започнато','на почеток','на пат','речиси','подготвено'][lvl(p)];
const sdot=sub=>'<i class="sdot" style="background:'+sub.color+'"></i>';
const ringOne=(p,sz)=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 112 112" role="img" aria-label="Знаење сега '+Math.round(p*100)+'%, '+rlab(p)+'"><g fill="none" stroke-linecap="round" stroke-width="13" transform="rotate(-90 56 56)">'+(lvl(p)?ring(47,p,rcol(p)):'<circle cx="56" cy="56" r="47" stroke="var(--grey)"/>')+'</g><text x="56" y="66" text-anchor="middle" font-size="29" font-weight="700" fill="currentColor">'+Math.round(p*100)+'</text></svg>';
const etypeHTML=id=>segHTML(id,[['колоквиум','Колоквиум'],['испит','Испит']],exW(SUB,S).n,'Вид');
const exLine=(sub,st)=>{const w=exW(sub,st).n,d=daysTo((st.set||{}).exam||'');return d===null?'без датум':d<0?w+': поминат':w+(d===0?' денес':d===1?' утре':' за '+d+' дена')};
const secS=t=>t.replace(/,.*$/,'').replace(/\.\.\.$/,'');
const meter=p=>'<div class="meter"><i style="width:'+Math.round(p*100)+'%;background:'+rcol(p)+'"></i></div>';
function readyHTML(){const det=LS.get('study-detail')==='1',so=LS.get('study-sort')||'best',key=s=>{const d=daysTo((stateOf(s.id).set||{}).exam||'');return d===null||d<0?9999:d};
  let h='<div class="panel" style="margin-bottom:16px"><h3>Подготвеност по предмет</h3><div class="rsubs">'+SUBS.slice().sort((a,b)=>key(a)-key(b)).map(s=>{const st=stateOf(s.id),r=readiness(s,st);return'<button class="rsub" data-sub="'+s.id+'"'+(s.id===SUB.id?' aria-current="true"':'')+'>'+ringOne(r.score,60)+'<span><b>'+sdot(s)+esc(s.name)+'</b><small>'+rlab(r.score)+' · '+esc(exLine(s,st))+'</small><small>'+r.seen+' од '+r.n+' видени</small></span></button>'}).join('')+'</div></div>';
  const r=readiness(SUB,S),sn=r.secs.filter(x=>x.seen).sort((a,b)=>b.m-a.m);
  h+='<div class="panel" style="margin-bottom:16px"><div class="sideh"><h3 style="margin:0">'+sdot(SUB)+esc(SUB.name)+': '+pct(r.score)+' знаење сега</h3><button class="b sm" data-act="rdet" aria-expanded="'+det+'">'+(det?'Скриј детали':'Детално')+'</button></div>'+
    '<div class="rparts">'+[['Покриеност',r.cov],['Меморија сега',r.mem],['Точност',r.acc],['Последни тестови',r.test]].map(([a,v])=>'<div><span>'+a+'</span><b>'+pct(v)+'</b>'+meter(v||0)+'</div>').join('')+'</div>'+
    (sn.length>1?'<p class="note" style="margin:12px 0 0">Најдобро: <b>'+esc(secS(sn[0].name))+'</b> ('+pct(sn[0].m)+') · Најслабо: <b>'+esc(secS(sn[sn.length-1].name))+'</b> ('+pct(sn[sn.length-1].m)+')'+(sn.length<r.secs.length?' · Незапочнати делови: '+(r.secs.length-sn.length):'')+'</p>':'');
  if(det){const L2=r.secs.slice();if(so==='best')L2.sort((a,b)=>b.m-a.m);if(so==='weak')L2.sort((a,b)=>a.m-b.m);
    h+='<div style="margin:18px 0 8px">'+segHTML('rsort',[['best','Најдобри'],['weak','Најслаби'],['order','По ред']],so,'Редослед')+'</div>'+L2.map(x=>'<details class="rsec"><summary><span class="rn">'+esc(secS(x.name))+'</span><span class="rm">'+meter(x.m)+'<b>'+pct(x.m)+'</b></span><small>'+x.seen+' / '+x.n+' видени · точност '+pct(x.acc)+' · меморија '+pct(x.mem)+' · тежина '+pct(x.w)+'</small></summary>'+
      x.items.slice().sort((a,b)=>so==='order'?a.n-b.n:so==='weak'?a.m-b.m:b.m-a.m).map(q=>'<button class="wl" data-open="'+q.n+'"><span><i class="dot k-'+kind(q.n)+'"></i>'+q.n+'. '+qTl(Q[q.n])+'</span><span>'+(q.seen?pct(q.m):'ново')+'</span></button>').join('')+'</details>').join('')+
      '<p class="note" style="margin:12px 0 0">'+X.One+' = меморија сега (FSRS) × последните три оценки; невидено = 0. '+'Тестовите се прикажани одделно и не влегуваат во прстенот.'+' Тежината на дел е според '+(SUB.sectionWeights?'уделот во оценката':(SUB.blueprints||[]).length?'шемата на испитот':'бројот на '+X.its+'')+'.</p>'}
  return h+'</div>'}

/* ---------- stats ---------- */
function renderStats(){const el=$('#v-stats'),f=(el.querySelector('#find')||{}).value||'',lv=Object.entries(S.log).sort((a,b)=>a[0]<b[0]?-1:1),td=today();
  const sum=k=>lv.reduce((a,[,l])=>a+(l[k]||0),0),ms=sum('ms'),n=sum('n'),ok=sum('ok'),hd=sum('hd'),bad=sum('bad'),studied=new Set(lv.filter(([,l])=>l.ms>=6e4||l.n).map(([k])=>k));
  let streak=0,k=studied.has(td)?td:addD(td,-1);while(studied.has(k)){streak++;k=addD(k,-1)}
  const avgT=S.tests.length?Math.round(S.tests.reduce((a,t)=>a+t.pct,0)/S.tests.length):null,kc={new:0,learning:0,weak:0,ok:0,strong:0};D.questions.forEach(q=>kc[kind(q.n)]++);
  const pc=x=>n?Math.round(x/n*100)+'%':'–';
  let h=readyHTML()+'<div class="stats"><div class="stat"><div class="big">'+hm(ms)+'</div>вкупно учење</div><div class="stat"><div class="big">'+studied.size+'</div>'+(studied.size===1?'ден учено':'дена учено')+'</div><div class="stat"><div class="big">'+streak+'</div>'+(streak===1?'ден по ред':'дена по ред')+'</div><div class="stat"><div class="big">'+pc(ok)+'</div>точни · од '+n+' оценки</div><div class="stat"><div class="big">'+bad+'</div>грешни · '+hd+' тешки</div><div class="stat"><div class="big">'+S.tests.length+'</div>тестови'+(avgT!==null?' · просек '+avgT+'%':'')+'</div>'+(window.POMO?POMO.statHTML():'')+'</div>';
  /* minutes per day, last 14 days */
  const days=[];for(let i=13;i>=0;i--)days.push(addD(td,-i));const mins=days.map(d=>Math.round(((S.log[d]||{}).ms||0)/6e4)),mx=Math.max(...mins),top=mx<=0?30:Math.ceil(mx/(mx>60?30:10))*(mx>60?30:10),mi=mins.indexOf(mx);
  h+='<div class="grid2"><div class="panel"><h3 style="margin-bottom:2px">Минути учење по ден</h3><p class="note" style="margin:0 0 10px">Последни 14 дена</p><div class="chart">'+[.5,1].map(f=>'<div class="gl" style="bottom:'+(f*100*(160-18)/160)+'%"><span>'+Math.round(top*f)+'</span></div>').join('')+
    days.map((d,i)=>{const l=S.log[d]||{};return'<div class="col'+(mins[i]?'':' zero')+'" tabindex="0" data-tip="<b>'+esc(dLabel(d))+'</b><br>'+(l.ms?hm(l.ms):'0 мин')+(l.n?'<br>'+l.ok+' точни · '+l.hd+' тешки · '+l.bad+' грешни':'')+'">'+(i===mi&&mx>0?'<span class="vl">'+mx+'</span>':'')+'<div style="height:'+(mins[i]/top*100)+'%"></div></div>'}).join('')+'</div><div class="xax">'+days.map((d,i)=>'<span>'+(i%2===1?'':+d.slice(8))+'</span>').join('')+'</div></div>';
  /* grades split */
  h+='<div class="panel"><h3 style="margin-bottom:2px">Оценки</h3><p class="note" style="margin:0 0 10px">Учење и тестови заедно</p>'+(n?'<div class="sbar" role="img" aria-label="'+ok+' точни, '+hd+' тешки, '+bad+' грешни">'+[[ok,'var(--green)','Точни (Добро/Лесно)'],[hd,'var(--orange)','Тешки'],[bad,'var(--red)','Грешни (Повторно)']].filter(x=>x[0]).map(([v,c,t])=>'<i style="flex:'+v+';background:'+c+'" data-tip="<b>'+t+'</b><br>'+v+' · '+pc(v)+'"></i>').join('')+'</div>':'<div class="sbar"></div>')+
    '<div class="leg2"><span><i style="background:var(--green)"></i>Точни '+ok+' <small>'+pc(ok)+'</small></span><span><i style="background:var(--orange)"></i>Тешки '+hd+' <small>'+pc(hd)+'</small></span><span><i style="background:var(--red)"></i>Грешни '+bad+' <small>'+pc(bad)+'</small></span></div>';
  /* heatmap of studied days, last 12 weeks */
  const st=addD(td,-((new Date(td+'T00:00').getDay()+6)%7)-77);let cells='';for(let i=0;i<84;i++){const d=addD(st,i),m=((S.log[d]||{}).ms||0)/6e4;cells+=d>td?'<i class="f"></i>':'<i class="'+(m<1?'':m<15?'h1':m<30?'h2':m<60?'h3':'h4')+'" data-tip="<b>'+esc(dLabel(d))+'</b><br>'+(m>=1?Math.round(m)+' мин':'не е учено')+'"></i>'}
  h+='<h3 style="margin:22px 0 8px">Денови на учење</h3><div class="hm" aria-label="Денови на учење, последни 12 недели">'+cells+'</div><div class="hmleg">0<i></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i>60+ мин</div></div></div>';
  /* most missed */
  const mm=D.questions.map(q=>q.n).filter(n=>S.cards[n]).map(n=>[n,S.cards[n].g.filter(g=>g===1).length+S.cards[n].l]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,6);
  h+='<div class="grid2"><div class="panel"><h3>Најчесто грешени</h3>'+(mm.length?mm.map(([n,e])=>'<button class="wl" data-open="'+n+'"><span>'+n+'. '+qTl(Q[n])+'</span><span>'+e+(e===1?' грешка':' грешки')+'</span></button>').join(''):'<p class="note" style="margin:0">Уште нема грешки.</p>')+'</div>';
  h+='<div class="panel"><h3>Состојба на '+X.def+'</h3>'+Object.entries(KIND).map(([a,b])=>'<div class="wl" style="cursor:default"><span><i class="k-'+a+'" style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px"></i>'+b+'</span><span>'+kc[a]+'</span></div>').join('')+'</div></div>';
  if(S.tests.length)h+='<div class="panel" style="margin-bottom:16px"><h3>Пробни тестови</h3><div class="scroll"><table><tr><th>Датум</th><th>Вид</th><th>'+X.Its+'</th><th>'+esc(cap(lab('keys')))+'</th><th>Време</th></tr>'+S.tests.slice().reverse().map(t=>'<tr><td style="white-space:nowrap">'+esc(DMY(t.date))+'</td><td>'+(t.kind==='final'?'Завршен':t.kind==='mid'?'Задолжителен':t.label?esc(t.label):'Сопствен')+'</td><td>'+t.list.join(', ')+'</td><td>'+t.pct+'%</td><td style="white-space:nowrap">'+t.used+(t.min?' / '+t.min:'')+' мин</td></tr>').join('')+'</table></div></div>';
  h+='<h2 style="margin-top:8px">Сите '+X.its+'</h2><div class="row" style="margin-bottom:6px"><div style="flex:1"><label for="find">Најди '+X.one+'</label><input id="find" type="search" placeholder="'+esc(SUB.search||'')+'" value="'+esc(f)+'"></div></div><div id="tilewrap"></div>';
  if(studied.size<2)h+='<p class="note">Времето и оценките се бележат од оваа верзија натаму.</p>';
  el.innerHTML=h;paintTiles();el.querySelector('#find').oninput=paintTiles}

/* ---------- settings ---------- */
function srow(t,n,c,x){return'<div class="srow'+(x||'')+'"><div><h4>'+t+'</h4>'+(n?'<p'+(n.id?' id="'+n.id+'"':'')+'>'+(n.t||n)+'</p>':'')+'</div><div class="rc">'+c+'</div></div>'}
let setScope='sub'; // which half of settings is shown: this subject, or everything shared by all subjects
function renderSet(){const el=$('#v-set'),s=S.set,tp=testPlan(),thm=getT()||'',dx=daysTo(s.exam);
  const top='<div class="setsc">'+segHTML('sscope',[['sub',esc(SUB.name)],['all','Општо']],setScope,'Поставки за')+'<p class="note">'+(setScope==='all'?'Важи за сите предмети.':'Важи само за '+esc(SUB.name)+'.')+'</p></div>';
  const sub='<div class="sgh">План</div><div class="sgrp">'+srow('Вид','Колоквиум или испит: важи само за овој предмет.',etypeHTML('etp2'))+
    srow('Датум на '+X.exd+'',dx===null?'Без датум нема распоред по денови ни задолжителни тестови.':dx<0?'Датумот е поминат.':dx===0?'Денес.':dx===1?'Утре.':'За '+dx+' дена.',dateHTML('sex',s.exam))+
    srow(''+X.Its+' во планот','Со промена на планот се менуваат новите '+X.its+' на ден и тестовите.','<button class="b sm" data-act="plan">'+NP()+' од '+NQ()+' · промени</button>')+'</div>'+
  '<div class="sgh">Распоред</div><div class="sgrp">'+
    srow('Нови '+X.its+' на ден',s.autoNew?'Автоматски: незапочнатите '+X.its+' се делат на деновите до '+X.exd+'.':'Рачно: ист број секој ден, без надоместување за пропуштени денови. Препорачано: Автоматски.',segHTML('sauto',[[1,'Автоматски'],[0,'Рачно']],s.autoNew?1:0,'Нови '+X.its+' на ден'))+
    (s.autoNew&&s.exam?srow('Денес',{id:'qnote',t:esc(quotaNote())},'<span class="bigv">'+newQuota()+'<small>нови</small></span>'):srow('Број на ден',{id:'qnote',t:esc(s.autoNew?quotaNote():manualNote())},numHTML('snew',s.newPerDay,1,NQ(),1)))+
    srow('Прашај по колку картички','Тоа што е ново прочитано се враќа за присетување по толку други картички.',numHTML('sgap',s.gap,1,10,1))+
    (SUB.tracks&&SUB.tracks.length>1?srow('Мешано учење','Во фокус „Мешано“: по колку картички '+esc(SUB.tracks[0].name.toLowerCase())+' доаѓа една од '+esc(SUB.tracks.slice(1).map(x=>'„'+x.name+'“').join(', '))+'. Ги кине долгите низи теорија.',segHTML('smix',[[2,'2'],[3,'3'],[4,'4'],[6,'6']],mixN(),'Мешано учење')):'')+
    srow('Целно паметење','Колку сигурно сакаш да се сетиш кога '+X.sdef+' ќе се врати. 90% е препорачано (FSRS); 95% значи околу двојно почести повторувања, 85% поретки.',segHTML('sret',[[.85,'85%'],[.9,'90%'],[.95,'95%']],s.ret||.9,'Целно паметење'))+
    srow('Повторување пред '+X.ex,'„Паметно“ не ги враќа картичките со ≥95% меморија до '+X.exd+' (пишува „готово до '+X.ex+'“). „Секогаш пред“ ги закажува најдоцна ден пред '+X.exd+'.',segHTML('scap',[[0,'Паметно (≥95%)'],[1,'Секогаш пред']],s.capEx?1:0,'Повторување пред '+X.ex))+
    (D.intros.length?srow('Воведни концепти пред задачите','Кратки визуелни картички со графици и формули пред првите нови задачи од секој дел. Не влегуваат во тестовите.',segHTML('sintro',[[1,'Вклучени'],[0,'Скриени']],s.intros===false?0:1,'Воведни концепти'))+srow('Преглед или ресет на воведи','Отвори ги концептите во секое време или ресетирај ги за повторно да се појават во Учење.','<button class="b sm" data-act="intros">Отвори концепти</button><button class="b sm" data-act="resetintros">Прикажи ги повторно</button>'):'')+'</div>'+
  '<div class="sgh">Задолжителни тестови</div><div class="sgrp">'+
    srow('Тестови по распоред',!s.mtests?'Исклучени: нема тестови во распоредот.':!s.exam?'Постави датум на '+X.exd+' за да се закажат.':'Закажани: '+tp.map(t=>DMY(t.date)+' '+(t.kind==='final'?'(завршен)':'(пробен)')+(isDone(t)?' ✓':'')).join(' · ')+'. Пропуштен тест се пренесува на следниот ден.',segHTML('smt',[[1,'Вклучени'],[0,'Исклучени']],s.mtests?1:0,'Тестови по распоред'))+
    (finalBP()?srow('Завршен тест','Денот пред '+X.exd+', по шемата „'+esc(finalBP().name)+'“.','<span class="bigv">'+bpN(finalBP())+'<small>'+X.its+' · '+finalBP().min+' мин</small></span>'):
    srow('Завршен тест: '+X.its+'','Денот пред '+X.exd+', од целиот план.',numHTML('snq',s.n||SUB.test.n,1,20,1))+
    srow('Завршен тест: време','Минути. На '+X.exd+': '+SUB.test.n+' '+X.its+' за '+SUB.test.min+' минути.',numHTML('smin',s.min||SUB.test.min,5,240,5)))+'</div>'+
  '<div class="sgh">Предмет</div><div class="sgrp">'+
    srow('Боја на '+esc(SUB.name),'Точката на предметот. Без црвена, портокалова, жолта и зелена: тие се за нивоата на знаење.',swatchesHTML(SUB.color,'data-scol'),' full')+
    (SUB.own?srow('Сподели го со сите студенти','Испрати го предметот на GitHub за да го добијат и другите. Сопственикот го прегледува пред да се појави.','<button class="b sm" data-ghown>Сподели</button>'):'')+
    (SUB.own?srow('Избриши го '+esc(SUB.name),'Предметот го додаде ти, па е само во овој прелистувач. Напредокот останува.','<button class="b sm warn" data-owndel>Избриши</button>'):'')+'</div>'+
  '<div class="sgh">Изглед</div><div class="sgrp">'+
    srow('Панел со напредок','Прстен, најслаби '+X.its+' и мрежата со '+X.its+', покрај учењето.',segHTML('sside',[[1,'Прикажи'],[0,'Скриј']],s.side===false?0:1,'Панел со напредок'))+
    srow('Панел на телефон','На екран потесен од 860px: повлечи со прст од десно кон лево за да се појави, или нека стои најдолу под картичката.',segHTML('sdrw',[['swipe','Повлечи од десно'],['bottom','Најдолу']],s.sideMode==='bottom'?'bottom':'swipe','Панел на телефон'))+'</div>'+
  '<div class="sgh">Податоци</div><div class="sgrp">'+
    srow('Резервна копија на '+esc(SUB.name),where==='db'?'Напредокот се синхронизира меѓу уредите.':'Само за овој предмет. Синхронизацијата во „Општо“ ги пренесува сите предмети сама.','<button class="b sm" data-act="export">Копирај резервна копија</button><button class="b sm" data-act="import">Внеси</button>',' full')+
    srow('Избриши го напредокот по '+esc(SUB.name),'Другите предмети остануваат. Не може да се врати. Притисни двапати за потврда.','<button class="b sm warn" data-act="reset">Избриши</button>')+'</div>';
  el.innerHTML=top+(setScope==='all'?setAllHTML():sub)+'<div id="io"></div>'}
// settings shared by every subject: in a subject's Поставки → „Општо“, and from the home screen
function setAllHTML(){const p=window.PWA?PWA.row():{t:''};
  return'<div class="sgh">Уреди</div><div class="sgrp">'+syRow()+srow('Апликација на телефон',{id:'pwan',t:p.t},'<span id="pwab">'+(p.b||'')+'</span>')+'</div>'+
  '<div class="sgh">Предмети</div><div class="sgrp">'+srow('Предмети и приоритети','Кои предмети ги имаш, колоквиуми или сесија, колку ти е важен секој.','<button class="b sm" data-act="onb">Промени</button>')+
    srow('Нов предмет','Рачно, или со AI од твоите материјали (предавања, збирка, испити).','<button class="b sm" data-wiz>Додај предмет</button>')+'</div>'+
  '<div class="sgh">Изглед</div><div class="sgrp">'+srow('Тема','',segHTML('sth',[['','Систем'],['light','Светла'],['dark','Темна']],getT()||'','Тема'))+'</div>'}
document.addEventListener('click',e=>{if(!e.target.closest('[data-gset]'))return;const d=$('#dlg');d.className='gset';
  $('#dlgc').innerHTML='<div class="meta"><h2 style="margin:0">Поставки</h2><button class="b" style="margin-left:auto" data-act="close">Затвори</button></div><p class="note">Важат за сите предмети. Поставките за еден предмет (план, распоред, тестови) се во Поставки внатре во тој предмет.</p><div id="v-gset">'+setAllHTML()+'</div>';
  if(!d.open)d.showModal()});
function paintTiles(){const f=($('#find').value||'').toLowerCase();$('#tilewrap').innerHTML=D.sections.map((s,i)=>{const qs=D.questions.filter(q=>q.s===i&&(!f||(q.n+'. '+(q.t||'')+' '+q.q+' '+q.a).toLowerCase().includes(f)));return qs.length?'<div class="note">'+esc(s)+'</div><div class="tiles">'+qs.map(q=>'<button class="tile" data-open="'+q.n+'"><b class="k-'+kind(q.n)+'">'+q.n+'</b><span>'+qTl(q)+'</span></button>').join('')+'</div>':''}).join('')||'<p class="note">Нема '+X.one+' со тој збор.</p>'}
function openQ(n){const q=Q[n],c=S.cards[n];$('#dlgc').innerHTML='<div class="meta"><span class="pill">'+KIND[kind(n)]+'</span>'+(c&&c.r?'<span>Повторено '+c.r+'× · последна оценка: '+['Повторно','Тешко','Добро','Лесно'][(c.g[c.g.length-1]||3)-1]+(c.s==='review'?' · следно: '+ivl(c):'')+(c.S?' · меморија сега '+Math.round(retr(c)*100)+'%':'')+'</span>':'<span>Уште не е учено</span>')+'<button class="b" style="margin-left:auto" data-act="close">Затвори</button></div>'+qHead(q,1)+srcHTML(q)+hintHTML(q)+'<div class="ans">'+md(q.a)+'</div>'+simHTML(q,false)+'<div class="btns">'+(hasFull(n)?'<button class="b" data-dfull="'+n+'">'+esc(lab('full',q))+'</button>':'')+(c?'<button class="b warn" data-reset1="'+n+'">Ресетирај ја картичката</button>':'')+'</div><div id="dfb"></div>';$('#dlg').showModal()}
/* ---------- statistical tables modal (Phi, t, chi2) ---------- */
function phiCDF(x){const z=Math.abs(x)/Math.SQRT2,t=1/(1+.3275911*z),y=1-(((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t)*Math.exp(-z*z);return .5*(1+(x>=0?y:-y))}
const T_CRIT=[[1,3.078,6.314,12.706,31.821,63.657],[2,1.886,2.92,4.303,6.965,9.925],[3,1.638,2.353,3.182,4.541,5.841],[4,1.533,2.132,2.776,3.747,4.604],[5,1.476,2.015,2.571,3.365,4.032],[6,1.44,1.943,2.447,3.143,3.707],[7,1.415,1.895,2.365,2.998,3.499],[8,1.397,1.86,2.306,2.896,3.355],[9,1.383,1.833,2.262,2.821,3.25],[10,1.372,1.812,2.228,2.764,3.169],[11,1.363,1.796,2.201,2.718,3.106],[12,1.356,1.782,2.179,2.681,3.055],[13,1.35,1.771,2.16,2.65,3.012],[14,1.345,1.761,2.145,2.624,2.977],[15,1.341,1.753,2.131,2.602,2.947],[16,1.337,1.746,2.12,2.583,2.921],[17,1.333,1.74,2.11,2.567,2.898],[18,1.33,1.734,2.101,2.552,2.878],[19,1.328,1.729,2.093,2.539,2.861],[20,1.325,1.725,2.086,2.528,2.845],[22,1.321,1.717,2.074,2.508,2.819],[24,1.318,1.711,2.064,2.492,2.797],[25,1.316,1.708,2.06,2.485,2.787],[28,1.313,1.701,2.048,2.467,2.763],[30,1.31,1.697,2.042,2.457,2.75],[40,1.303,1.684,2.021,2.423,2.704],[60,1.296,1.671,2.0,2.39,2.66],[120,1.289,1.658,1.98,2.358,2.617],['∞',1.282,1.645,1.96,2.326,2.576]];
const C_CRIT=[[1,0,0,.001,.004,.016,2.706,3.841,5.024,6.635,7.879],[2,.01,.02,.051,.103,.211,4.605,5.991,7.378,9.21,10.597],[3,.072,.115,.216,.352,.584,6.251,7.815,9.348,11.345,12.838],[4,.207,.297,.484,.711,1.064,7.779,9.488,11.143,13.277,14.86],[5,.412,.554,.831,1.145,1.61,9.236,11.07,12.833,15.086,16.75],[6,.676,.872,1.237,1.635,2.204,10.645,12.592,14.449,16.812,18.548],[7,.989,1.239,1.69,2.167,2.833,12.017,14.067,16.013,18.475,20.278],[8,1.344,1.646,2.18,2.733,3.49,13.362,15.507,17.535,20.09,21.955],[9,1.735,2.088,2.7,3.325,4.168,14.684,16.919,19.023,21.666,23.589],[10,2.156,2.558,3.247,3.94,4.865,15.987,18.307,20.483,23.209,25.188],[11,2.603,3.053,3.816,4.575,5.578,17.275,19.675,21.92,24.725,26.757],[12,3.074,3.571,4.404,5.226,6.304,18.549,21.026,23.337,26.217,28.3],[13,3.565,4.107,5.009,5.892,7.042,19.812,22.362,24.736,27.688,29.819],[14,4.075,4.66,5.629,6.571,7.79,21.064,23.685,26.119,29.141,31.319],[15,4.601,5.229,6.262,7.261,8.547,22.307,24.996,27.488,30.578,32.801],[16,5.142,5.812,6.908,7.962,9.312,23.542,26.296,28.845,32,34.267],[17,5.697,6.408,7.564,8.672,10.085,24.769,27.587,30.191,33.409,35.718],[18,6.265,7.015,8.231,9.39,10.865,25.989,28.869,31.526,34.805,37.156],[19,6.844,7.633,8.907,10.117,11.651,27.204,30.144,32.852,36.191,38.582],[20,7.434,8.26,9.591,10.851,12.443,28.412,31.41,34.17,37.566,39.997],[22,8.643,9.542,10.982,12.338,14.041,30.813,33.924,36.781,40.289,42.796],[24,9.886,10.856,12.401,13.848,15.659,33.196,36.415,39.364,42.98,45.559],[25,10.52,11.524,13.12,14.611,16.473,34.382,37.652,40.646,44.314,46.928],[28,12.461,13.565,15.308,16.928,18.939,37.916,41.337,44.461,48.278,50.993],[30,13.787,14.953,16.791,18.493,20.599,40.256,43.773,46.979,50.892,53.672],[34,16.501,17.789,19.806,21.664,23.952,44.903,48.602,51.966,56.061,58.964],[40,20.707,22.164,24.433,26.509,29.051,51.805,55.758,59.342,63.691,66.766],[50,27.991,29.707,32.357,34.764,37.689,63.167,67.505,71.42,76.154,79.49]];
let TTAB='phi';
function openTables(tab){if(tab)TTAB=tab;let b='';
  if(TTAB==='phi'){let rows='';for(let r=0;r<=36;r++){const x=(r/10).toFixed(1);rows+='<tr><th>'+x+'</th>'+Array.from({length:10},(_,c)=>'<td>'+phiCDF(r/10+c/100).toFixed(4)+'</td>').join('')+'</tr>'}
    b='<p class="note" style="margin:0 0 10px">Стандардизирана нормална (збирка стр. 262): '+inl('$\\Phi(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_{-\\infty}^{x}e^{-t^2/2}\\,dt$, $\\Phi(-x)=1-\\Phi(x)$. Квантили $z_{\\alpha/2}$: $90\\%\\to 1.645$, $95\\%\\to 1.96$, $99\\%\\to 2.576$.')+'</p><div class="scroll"><table class="stbl"><tr><th>x</th>'+Array.from({length:10},(_,c)=>'<th>.0'+c+'</th>').join('')+'</tr>'+rows+'</table></div><p class="note" style="margin:8px 0 0">Напомена: печатната грешка во PDF на стр. 262 при x = 2.80 е коригирана на точната вредност 0.9974.</p>'}
  if(TTAB==='t'){b='<p class="note" style="margin:0 0 10px">Критични вредности за Студентова распределба '+inl('$t_{\\nu;\\,p}$ со горна опашка $P(T_\\nu > t_{\\nu;\\,p})=p$')+' (за 95% двостран ИД/тест користи колона <b>0.025</b>).</p><div class="scroll"><table class="stbl"><tr><th>ν \\ p</th><th>0.10</th><th>0.05</th><th>0.025</th><th>0.01</th><th>0.005</th></tr>'+T_CRIT.map(r=>'<tr><th>'+r[0]+'</th>'+r.slice(1).map(v=>'<td>'+v.toFixed(3)+'</td>').join('')+'</tr>').join('')+'</table></div>'}
  if(TTAB==='chi2'){b='<p class="note" style="margin:0 0 10px">Критични вредности '+inl('$\\chi^2_{\\nu;\\,p}$ со горна опашка $P(\\chi^2_\\nu > \\chi^2_{\\nu;\\,p})=p$')+' (за 95% двостран ИД/тест: <b>0.975</b> и <b>0.025</b>; за едностран тест со α=0.05: <b>0.05</b>).</p><div class="scroll"><table class="stbl"><tr><th>ν \\ p</th><th>0.995</th><th>0.99</th><th>0.975</th><th>0.95</th><th>0.90</th><th>0.10</th><th>0.05</th><th>0.025</th><th>0.01</th><th>0.005</th></tr>'+C_CRIT.map(r=>'<tr><th>'+r[0]+'</th>'+r.slice(1).map(v=>'<td>'+v.toFixed(3)+'</td>').join('')+'</tr>').join('')+'</table></div>'}
  $('#dlgc').innerHTML='<div class="meta" style="margin-bottom:12px"><span class="pill">Таблици</span><div class="seg ctl" role="group" aria-label="Таблици">'+[['phi','Φ(x) Нормална'],['t','Студентова t'],['chi2','χ² (Хи-квадрат)']].map(([k,t])=>'<button type="button" data-ttab="'+k+'" aria-pressed="'+(TTAB===k)+'">'+t+'</button>').join('')+'</div><button class="b sm" style="margin-left:auto" data-act="close">Затвори</button></div>'+b;
  if(!$('#dlg').open)$('#dlg').showModal();updateSegs()}
/* ---------- cheat sheet modal ---------- */
const sheetBtn=c=>SUB.sheet?'<button class="'+c+'" data-act="sheet">'+esc(SUB.sheet.name||'Подсетник')+'</button>':'';
let STAB=null,SFIND='';
function openSheet(tab){const sh=SUB.sheet;if(!sh)return;if(openSheet.of!==SUB.id){openSheet.of=SUB.id;SFIND='';STAB=null}if(tab)STAB=tab;if(!sh.tabs.some(x=>x.id===STAB))STAB=sh.tabs[0].id;
  $('#dlgc').innerHTML='<div class="meta" style="margin-bottom:12px"><span class="pill">'+esc(sh.name||'Подсетник')+'</span><button class="b sm" style="margin-left:auto" data-act="close">Затвори</button></div>'+
    '<div class="sheettabs" role="group" aria-label="Делови">'+sh.tabs.map(x=>'<button type="button" class="b sm" data-stab="'+esc(x.id)+'" aria-pressed="'+(x.id===STAB&&!SFIND)+'">'+esc(x.name)+'</button>').join('')+'</div>'+
    '<input id="sfind" type="search" placeholder="Барај низ целиот подсетник'+(sh.search?' (пр. '+esc(sh.search)+')':'')+'…" value="'+esc(SFIND)+'" aria-label="Барај во подсетникот">'+
    (sh.intro?'<p class="note" style="margin:8px 0 0">'+inl(sh.intro)+'</p>':'')+'<div id="sheetb" class="ans sheetb"></div>';
  paintSheet();if(!$('#dlg').open)$('#dlg').showModal()}
function paintSheet(){const sh=SUB.sheet,f=SFIND.trim().toLowerCase(),b=$('#sheetb');if(!b)return;
  b.innerHTML=f?sh.tabs.map(x=>'<h3>'+esc(x.name)+'</h3><div data-sec>'+md(x.md)+'</div>').join(''):md((sh.tabs.find(x=>x.id===STAB)||sh.tabs[0]).md);
  document.querySelectorAll('.sheettabs button').forEach(x=>x.setAttribute('aria-pressed',!f&&x.dataset.stab===STAB));
  if(!f)return;let hits=0;
  b.querySelectorAll('tr').forEach((r,i,all)=>{if(r.querySelector('th')&&!r.querySelector('td'))return;const ok=r.textContent.toLowerCase().includes(f);r.hidden=!ok;if(ok)hits++});
  b.querySelectorAll('table').forEach(t=>{const any=[...t.querySelectorAll('tr')].some(r=>r.querySelector('td')&&!r.hidden);t.closest('.scroll').hidden=!any});
  b.querySelectorAll('.li,p,pre,blockquote').forEach(e=>{const ok=e.textContent.toLowerCase().includes(f);e.hidden=!ok;if(ok)hits++});
  b.querySelectorAll('h4,h5').forEach(h=>{let n=h.nextElementSibling,any=false;while(n&&!/^H[345]$/.test(n.tagName)){if(!n.hidden)any=true;n=n.nextElementSibling}h.hidden=!any});
  b.querySelectorAll('[data-sec]').forEach(d=>{const any=[...d.children].some(c=>!c.hidden);d.hidden=!any;d.previousElementSibling.hidden=!any});
  if(!hits)b.insertAdjacentHTML('beforeend','<p class="note">Нема ништо со „'+esc(SFIND)+'“.</p>')}
function openIntros(n){if(n&&Q[n]){const q=Q[n];$('#dlgc').innerHTML='<div class="meta" style="margin-bottom:10px"><span class="pill ipill">Вовед · концепт</span><span>'+esc(D.sections[q.s].replace(/,.*$/,''))+'</span><button class="b sm" style="margin-left:auto" data-act="intros">← Сите концепти</button><button class="b sm" data-act="close">Затвори</button></div><div class="cardq">'+qTl(q)+'</div><div class="ans stmt">'+md(q.q)+'</div><div class="ans"><h4>Проверка (решение)</h4>'+md(q.a)+'</div>';if(!$('#dlg').open)$('#dlg').showModal();return}
  const body=D.sections.map((s,i)=>{const arr=D.intros.filter(q=>q.s===i);if(!arr.length)return'';return'<div class="note" style="margin:14px 0 6px">'+esc(s)+'</div><div class="tiles">'+arr.map((q,idx)=>'<button class="tile" data-openi="'+q.n+'"><b class="'+(S.intros[q.n]?'k-strong':'k-ok')+'">'+(idx+1)+'</b><span>'+qTl(q)+'</span></button>').join('')+'</div>'}).join('');
  $('#dlgc').innerHTML='<div class="meta" style="margin-bottom:10px"><span class="pill ipill">Концепти и графици</span><button class="b sm" style="margin-left:auto" data-act="close">Затвори</button></div><p class="note" style="margin:0 0 8px">Визуелни воведи со графици и формули на збирката по делови. Зелена ознака = веќе поминато.</p>'+body;
  if(!$('#dlg').open)$('#dlg').showModal()}

/* ---------- dashboard: every subject runs through its own scheduler (globals are swapped in, read only, then restored) ---------- */
let HM=null,HSEL=null;
function inSub(sub,f){if(sub.id===SUB.id)return f();const k=[SUB,D,Q,S];
  try{const st=stateOf(sub.id);SUB=sub;qsInto(sub);
    S=Object.assign(blank(),st,{set:Object.assign(blank().set,st.set)});S.intros=S.intros||{};S.log=S.log||{};S.tdone=S.tdone||[];S.tests=S.tests||[];
    if(S.set.pick){S.set.pick=S.set.pick.filter(n=>Q[n]&&!Q[n].examOnly&&!Q[n].intro);if(!S.set.pick.length)S.set.pick=null}
    return f()}finally{[SUB,D,Q,S]=k}}
const homeData=()=>mySubs().map(sub=>inSub(sub,()=>{rollDay();const td=today(),d=daysTo(S.set.exam||''),ex=d!==null&&d>=0?S.set.exam:'',on=!!S.set.planned&&(d===null||d>=0),days={},at=k=>days[k]||(days[k]={nw:0,rv:0,t:0});
  if(on){forecast().forEach((f,k)=>{if(ex&&k>=d)return;const cr=k===0&&S.set.cram,nw=cr?NP()-doneToday():f.nw,rv=cr?0:f.rv;if(nw||rv)Object.assign(at(addD(td,k)),{nw,rv})});
    const due=dueTest();if(due)at(td).t=due.min;
    testPlan().forEach(t=>{if(t.date>td&&!isDone(t)){const z=testSize(t);if(z.n)at(t.date).t=z.min}})}
  Object.values(days).forEach(x=>x.min=estMin(x.nw,x.rv)+x.t);
  return{sub,wt:wOf(sub,S),r:readiness(sub,S),d,ex,on,planned:!!S.set.planned,days,log:S.log,kind:exW(sub,S).n}}));
function renderHome(){if(!$('#onbb'))$('#ttl').insertAdjacentHTML('afterend','<span id="onbb"><button class="b sm" data-act="onb">Предмети и приоритети</button> <button class="b sm" data-gset>Поставки</button></span>');const el=$('#v-home'),td=today(),all=homeData().sort((a,b)=>(a.ex||'9')<(b.ex||'9')?-1:(a.ex||'9')>(b.ex||'9')?1:0),z={nw:0,rv:0,t:0,min:0},dayOf=(h,k)=>h.days[k]||z,sum=(k,f)=>all.reduce((a,h)=>a+dayOf(h,k)[f],0);
  if(!HSEL)HSEL=td;if(!HM)HM=[+td.slice(0,4),+td.slice(5,7)-1];
  const nx=all.find(h=>h.ex),dl=d=>d===0?'денес':d===1?'утре':'за '+d+' дена';
  let h='';const stats='<div class="stats"><div class="stat"><div class="big">'+hm(sum(td,'min')*6e4)+'</div>денес вкупно</div><div class="stat"><div class="big">'+(sum(td,'nw')+sum(td,'rv'))+'</div>картички денес</div><div class="stat"><div class="big">'+(nx?dl(nx.d):'–')+'</div>'+(nx?'прв рок · '+esc(nx.sub.name):'нема датуми')+'</div></div>';
  h+=outcomesHTML()+cmCardHTML();
  h+=stats+'<div class="hcards">'+all.map(x=>{const t=dayOf(x,td);return'<button class="hcard" data-sub="'+x.sub.id+'"'+(x.on&&x.ex?'':' data-plan="1"')+'><span class="hct">'+ringOne(x.r.score,72)+'<span><b>'+sdot(x.sub)+esc(x.sub.name)+'</b><small>'+(x.d===null?cap(x.kind)+' без датум':x.d<0?cap(x.kind)+' помина':cap(x.kind)+' · '+dLabel(x.ex).replace(/ \d{4}$/,''))+'</small><small>'+(x.ex?dl(x.d):x.r.seen+' од '+x.r.n+' видени')+'</small>'+(x.wt.badge?'<small class="hbadge'+(x.wt.hot?' hot':'')+'">'+x.wt.badge+'</small>':'')+'</span></span><span class="hcf">'+(!x.on||!x.ex?'<span class="pill">'+(x.d!==null&&x.d<0?'Постави нов датум':'Постави датум')+'</span>':'')+(x.on?'<span>Денес: '+(t.nw||t.rv?[t.nw&&t.nw+' нови',t.rv&&t.rv+' повторувања'].filter(Boolean).join(' · '):'нема картички')+(t.t?' · тест':'')+'</span>':'')+'</span></button>'}).join('')+'</div>';
  const[y,m]=HM,first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();let c='';for(let i=0;i<first;i++)c+='<span></span>';
  for(let d=1;d<=n;d++){const k=y+'-'+pad(m+1)+'-'+pad(d),exs=all.filter(x=>x.ex===k),w=all.filter(x=>x.days[k]),min=sum(k,'min'),ms=k<=td?all.reduce((a,x)=>a+((x.log[k]||{}).ms||0),0):0,tst=w.some(x=>x.days[k].t);
    let body='';
    if(exs.length)body+=exs.map(x=>'<em>'+(x.kind==='колоквиум'?'Колок.':esc(cap(x.kind)))+'</em>').join('');
    if(ms>=6e4&&k<td)body+='<span class="did">✓ '+Math.round(ms/6e4)+'<span class="w"> мин</span></span>';
    if(w.length)body+='<span class="hl"><span>'+(min>=60?Math.round(min/60)+'<span class="w"> ч</span>':min+'<span class="w"> мин</span>')+'</span>'+(exs.length?'':'<span class="hdots">'+w.map(x=>sdot(x.sub)).join('')+'</span>')+'</span>';
    c+='<button type="button" class="hday'+(k<td?' past':'')+(k===td?' tdy':'')+(w.length?' has':'')+(exs.length?' exam':'')+(tst?' tst':'')+(k===HSEL?' sel':'')+'" data-hday="'+k+'" aria-pressed="'+(k===HSEL)+'" aria-label="'+esc(dLabel(k)+(exs.length?', '+exs.map(x=>x.kind+' '+x.sub.name).join(', '):'')+(min?', '+min+' минути':''))+'"'+(exs.length?' style="background:'+exs[0].sub.color+'"':'')+'><b>'+d+'</b>'+body+'</button>'}
  h+='<div class="panel"><div class="sideh"><h2 style="margin:0">'+cap(MON[m])+' '+y+'</h2><span class="hnav"><button type="button" data-hm="-1" aria-label="Претходен месец">‹</button><button type="button" data-hm="1" aria-label="Следен месец">›</button></span></div><div class="mg hmg">'+WD.map(w=>'<i>'+w+'</i>').join('')+c+'</div>';
  const rows=all.filter(x=>x.days[HSEL]||x.ex===HSEL||((x.log[HSEL]||{}).ms||0)>=6e4);
  h+='<div class="hdet"><div class="sideh"><h3 style="margin:0">'+dLabel(HSEL)+(HSEL===td?' · денес':'')+'</h3><b>'+(sum(HSEL,'min')?hm(sum(HSEL,'min')*6e4):'')+'</b></div>'+(rows.map(x=>{const t=x.days[HSEL],l=(x.log[HSEL]||{}).ms||0;return'<button class="wl" data-sub="'+x.sub.id+'"'+(x.on?' data-go="'+HSEL+'"':' data-plan="1"')+'><span>'+sdot(x.sub)+esc(x.sub.name)+'</span><span>'+[x.ex===HSEL&&cap(x.kind),t&&t.nw&&t.nw+' нови',t&&t.rv&&t.rv+' повторувања',t&&t.t&&'тест '+t.t+' мин',t&&t.min&&'≈ '+hm(t.min*6e4),l>=6e4&&HSEL<=td&&'учено '+hm(l)].filter(Boolean).join(' · ')+'</span></button>'}).join('')||'<p class="note" style="margin:8px 0 0">Нема ништо закажано.</p>')+'</div></div>';
  el.innerHTML=h}

/* ---------- subject switcher ---------- */
const GRID='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>';
function subClose(){const m=$('#subm');if(m)m.remove();$('#subb').setAttribute('aria-expanded','false')}
function subMenu(){if($('#subm'))return subClose();const m=document.createElement('div');m.id='subm';m.className='subm';m.setAttribute('role','group');m.setAttribute('aria-label','Предмети');
  m.innerHTML='<button class="rsub" data-act="home"'+(view==='home'?' aria-current="true"':'')+'><span class="hic">'+GRID+'</span><span><b>Сите предмети</b><small>заеднички календар</small></span></button>'+mySubs().map(s=>{const st=stateOf(s.id),r=readiness(s,st);return'<button class="rsub" data-sub="'+s.id+'"'+(view!=='home'&&s.id===SUB.id?' aria-current="true"':'')+'>'+ringOne(r.score,46)+'<span><b>'+sdot(s)+esc(s.name)+'</b><small>'+esc(exLine(s,st))+'</small></span></button>'}).join('');
  $('.bar').appendChild(m);$('#subb').setAttribute('aria-expanded','true')}
document.addEventListener('pointerdown',e=>{if($('#subm')&&!e.target.closest('#subm,#subb'))subClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#subm')){subClose();$('#subb').focus()}});
function loadState(hot){S=T=null;try{S=(hot&&hot.S)||JSON.parse(LS.get(SUB.id+'-state')||'null')}catch(e){}
  if(!S||S.v!==1)S=blank();norm();try{T=(hot&&hot.T)||JSON.parse(LS.get(SUB.id+'-test')||'null')}catch(e){}
  if(T&&!(T.list||[]).every(n=>Q[n]))T=null;L={q:[],cur:null,shown:false,write:false};P=null;SEL=null;resetArm=0}
function enterSub(sub){tickTime();if(hbDirty){hbDirty=false;save()}
  if(dbDoc&&pending){pending=false;clearTimeout(deb);dbDoc.set(JSON.parse(JSON.stringify(S))).catch(()=>{})}
  clearInterval(tick);calClose();if($('#dlg').open)$('#dlg').close();dbDoc=null;where='local';setSubject(sub);loadState();hbT=Date.now();paintBox();paintStatus();syncSubject()}
/* ---------- combined session: today's cards of every planned subject, in blocks of 5; the real subject is active while its block runs,
   so grades, schedule and time always land in the card's own subject ---------- */
const CMN=5;
function cmLists(){return mySubs().map(sub=>inSub(sub,()=>{rollDay();const d=daysTo(S.set.exam||''),ok=!!S.set.planned&&(d===null||d>=0);const l=ok?learnLists():{lr:[],rv:[],nw:[]},wt=wOf(sub,S);
  return{id:sub.id,name:sub.name,math:!!sub.math,ex:d===null?9999:d,cram:ok&&!!S.set.cram,ok:ok&&!S.set.cram&&!wt.done,rev:[...l.lr,...l.rv],nw:l.nw,w:wt.w,why:wt.why,hot:wt.hot,color:sub.color,short:shortName(sub)}})).sort((a,b)=>b.w-a.w||a.ex-b.ex)}
const cmPick=ls=>cmAlloc(ls.filter(x=>x.ok),budget());
function startCM(){const ls=cmPick(cmLists()),blocks=[],rr=(key,p)=>{for(let k=0;;k++){let any=false;ls.forEach(x=>{const bs=blockOf(x,ls),part=x[key].slice(k*bs,(k+1)*bs);if(part.length){any=true;const pp=typeof p==='function'?p(x):p;blocks.push({sub:x.id,items:part.map(n=>({n,p:pp}))})}});if(!any)break}};
  rr('rev','recall');rr('nw',x=>x.math?'recall':'read');if(!blocks.length)return;
  const left=new Set(blocks.flatMap(b=>b.items.map(i=>b.sub+':'+i.n)));CM={blocks,left,total:left.size};L={q:[],cur:null,shown:false,write:false};view='learn';nextCard();show('learn');scrollTo(0,0)}
function cmAdvance(){while(CM.blocks.length){const b=CM.blocks.shift();if(b.sub!==SUB.id)enterSub(SUBS.find(x=>x.id===b.sub));L.q=b.items.filter(i=>{if(Q[i.n]&&!Q[i.n]._del)return true;CM.left.delete(b.sub+':'+i.n);return false});if(L.q.length)return}}
/* a card that must come back: inside this block if there is room, otherwise in the subject's next block */
function putBack(gap,n){const it={n,p:'recall'};if(CM&&gap>L.q.length){const b=CM.blocks.find(x=>x.sub===SUB.id);if(b)b.items.splice(Math.min(gap-L.q.length,b.items.length),0,it);else CM.blocks.push({sub:SUB.id,items:[it]});return}L.q.splice(Math.min(gap,L.q.length),0,it)}
function endCM(){if(!CM)return false;CM=null;L={q:[],cur:null,shown:false,write:false};document.body.classList.remove('combo');return true}
const cmDone=()=>CM.total-CM.left.size;
function cmHead(side){const d=cmDone();return'<div class="modebar cmbar"><b class="cmn">'+sdot(SUB)+esc(SUB.name)+'</b><span class="note">'+Math.min(CM.total,d+1)+' од '+CM.total+'</span>'+side+'<button class="b sm" data-act="cmend">Заврши</button></div><div class="track cmt"><div style="width:'+Math.round(d/CM.total*100)+'%"></div></div>'}
function switchSubject(id,o){o=o||{};const sub=SUBS.find(x=>x.id===id),home=view==='home';if(!sub)return;
  const had=endCM();if(id!==SUB.id)enterSub(sub);
  else if(!home&&!had)return;
  if(o.plan){P=null;L.plan=true;show('learn')}
  else{if(o.day)SEL=o.day;show(T&&T.phase==='run'&&(home||view==='learn')?'test':home?'sched':view)}
  scrollTo(0,0)}

/* ---------- events ---------- */
function show(v){if(v!=='learn')endCM();const was=view;view=v;document.body.classList.toggle('combo',!!CM);document.body.classList.toggle('edm',v==='edit');paintBar();if(v!=='test')clearInterval(tick);if(v==='home')renderHome();if(was!==v)drawer(false);if(was!==v)requestAnimationFrame(()=>['#v-'+v,'#ttl','#sub',...(drawerOn()?[]:['#side'])].forEach(q=>{const e=$(q);e.classList.remove('enter');void e.offsetWidth;e.classList.add('enter')}));planSide(v!=='learn');paintStatus();document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));VIEWS.forEach(x=>$('#v-'+x).classList.toggle('hide',x!==v));if(v==='learn'){if(!L.cur&&!L.q.length)buildLearn();else renderLearn()}if(v==='test')renderTest();if(v==='sched')renderSched();if(v==='stats')renderStats();if(v==='edit')renderEdit();if(v==='set')renderSet()}
const VIEWS=['home','learn','test','sched','stats','edit','set'];
/* phones: progress panel slides in from the right (swipe right-to-left), or sits at the bottom */
const drawerOn=()=>!!S&&S.set.sideMode!=='bottom'&&S.set.side!==false&&matchMedia('(max-width:860px)').matches;
function applyDrawer(){document.body.classList.toggle('drw',!!S&&S.set.sideMode!=='bottom');if(!drawerOn())drawer(false)}
function drawer(o){const sd=$('#side');sd.style.transform='';sd.style.transition='';sd.classList.toggle('open',!!o);if(o)sd.scrollTop=0}
let sw=null;
addEventListener('touchstart',e=>{sw=null;if(view!=='learn'||!drawerOn()||e.touches.length>1||$('#dlg').open)return;if(e.target.closest('.scroll,textarea,input,pre,.tip'))return;const p=e.touches[0];sw={x:p.clientX,y:p.clientY,t:Date.now(),open:$('#side').classList.contains('open'),dir:0,dx:0}},{passive:true});
addEventListener('touchmove',e=>{if(!sw)return;const p=e.touches[0],dx=p.clientX-sw.x,dy=p.clientY-sw.y;
  if(!sw.dir){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;sw.dir=Math.abs(dx)>Math.abs(dy)*1.2&&(sw.open?dx>0:dx<0)?1:-1}
  if(sw.dir!==1)return;e.preventDefault();const sd=$('#side'),w=sd.offsetWidth;sw.dx=dx;sd.style.transition='none';sd.style.transform='translateX('+(sw.open?Math.max(0,dx):Math.max(0,w+dx))+'px)'},{passive:false});
addEventListener('touchend',()=>{if(!sw)return;const s0=sw;sw=null;if(s0.dir!==1)return;const w=$('#side').offsetWidth,v=Math.abs(s0.dx)/Math.max(1,Date.now()-s0.t);const go=Math.abs(s0.dx)>w*.3||v>.5;drawer(s0.open?!go:go)});
addEventListener('touchcancel',()=>{if(sw&&sw.dir===1)drawer(sw.open);sw=null});
addEventListener('resize',()=>{if(!drawerOn())drawer(false)});
function refresh(){if(view==='home')renderHome();if(view==='sched')renderSched();if(view==='stats')renderStats();if(view==='edit')renderEdit();if(view==='set')renderSet()}
let resetArm=0;
document.addEventListener('pointerdown',e=>{if(CAL&&!e.target.closest('#cal,.dpb'))calClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#side').classList.contains('open')){drawer(false);e.stopPropagation();return}if(e.key==='Escape'&&CAL){calClose();e.stopPropagation()}},true);
addEventListener('resize',()=>{if(CAL)calClose()});
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const a=t.dataset.act;
  if(t.dataset.dpo){if(CAL&&CAL.id===t.dataset.dpo)return calClose();return calOpen(t.dataset.dpo,t)}
  if(t.dataset.cm){CAL.m+= +t.dataset.cm;if(CAL.m<0){CAL.m=11;CAL.y--}if(CAL.m>11){CAL.m=0;CAL.y++}return calPaint()}
  if(t.dataset.cd!==undefined&&CAL){const id=CAL.id;setDP(id,t.dataset.cd);calClose();const i=$('#'+id);i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return}
  if(t.dataset.sg){const g=$('#'+t.dataset.sg);g.dataset.val=t.dataset.sv;g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===t));const sv=t.dataset.sv;if(t.dataset.sg==='sauto'){S.set.autoNew=sv==='1';L={q:[],cur:null,shown:false,write:false};save();setTimeout(renderSet,300)}if(t.dataset.sg==='sret'){S.set.ret=+sv;save();setTimeout(renderSet,300)}if(/^etp/.test(t.dataset.sg)){S.set.etype=sv;save();setTimeout(()=>view==='learn'?renderLearn():refresh(),300)}if(t.dataset.sg==='rsort'){LS.set('study-sort',sv);setTimeout(renderStats,300)}if(t.dataset.sg==='tkind'){S.set.tmode=sv;save();setTimeout(renderTest,300)}if(t.dataset.sg==='smt'){S.set.mtests=sv==='1';save();setTimeout(renderSet,300)}if(t.dataset.sg==='scap'){S.set.capEx=sv==='1';save();setTimeout(renderSet,300)}if(t.dataset.sg==='sintro'){S.set.intros=sv==='1';L={q:[],cur:null,shown:false,write:false};save();setTimeout(renderSet,300)}if(t.dataset.sg==='sth'){setT(sv||null);applyTheme()}if(t.dataset.sg==='sscope'){setScope=sv;setTimeout(renderSet,250)}if(t.dataset.sg==='lfoc'){S.set.focus=sv;S.set.fsec=-1;save();setTimeout(buildLearn,250)}if(t.dataset.sg==='smix'){S.set.mixN=+sv;L={q:[],cur:null,shown:false,write:false};save();setTimeout(renderSet,300)}if(t.dataset.sg==='sside'){S.set.side=sv==='1';save();applyDrawer()}if(t.dataset.sg==='sdrw'){S.set.sideMode=sv;save();applyDrawer()}return}
  if(t.dataset.step){const i=$('#'+t.dataset.for),st=+t.dataset.step;i.value=Math.min(+i.max,Math.max(+i.min,(+i.value||0)+st));i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return}
  if(t.dataset.v)return show(t.dataset.v);
  if(t.dataset.mode){const on=t.dataset.mode==='1';if(on===!!S.set.cram)return;t.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===t));setTimeout(()=>{S.set.cram=on;save();buildLearn();const v=$('#v-learn');v.classList.remove('enter');void v.offsetWidth;v.classList.add('enter')},280);return}
  if(t.dataset.pq){const d=new Date();d.setDate(d.getDate()+ +t.dataset.pq);P.exam=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());setDP('pex',P.exam);return paintPlan()}
  if(t.dataset.open)return openQ(+t.dataset.open);
  if(t.dataset.day){SEL=t.dataset.day;return renderSched()}
  if(a==='stest')return startDue();
  if(a==='opendrawer')return drawer(true);
  if(a==='hideside'&&drawerOn())return drawer(false);
  if(a==='autonew'){S.set.autoNew=true;save();buildLearn();return}
  if(a==='hideside'||a==='toggleside'){S.set.side=a==='hideside'?false:S.set.side===false;save();planSide(false);if(view==='learn')renderLearn();if(S.set.side!==false){const e=$('#side');e.classList.remove('enter');void e.offsetWidth;e.classList.add('enter')}return}
  if(a==='tab-sched')return show('sched');
  if(t.dataset.g)return gradeLearn(+t.dataset.g);
  if(t.dataset.full)return showFull(+t.dataset.full,$('#fb'+t.dataset.full));
  if(t.dataset.dfull)return showFull(+t.dataset.dfull,$('#dfb'));
  if(t.dataset.reset1){delete S.cards[t.dataset.reset1];save();$('#dlg').close();refresh();return}
  if(t.dataset.tg){const n=+t.dataset.n;T.gr[n]=+t.dataset.tg;saveTest();const y=scrollY;renderTest();scrollTo(0,y);return}
  if(a==='readok'){const n=L.cur.n,c=cardOf(n);c.s='learning';c.st=0;c.d=Date.now()+60e3;S.newDone++;dayLog().nw++;putBack(S.set.gap,n);save();return nextCard()}
  if(a==='show'){const m=$('#mine');if(m)L.draft=m.value;L.shown=true;return renderLearn()}
  if(a==='write'){const m=$('#mine');if(m)L.draft=m.value;L.write=!L.write;LS.set('study-write-'+SUB.id,L.write?'1':'');renderLearn();const n=$('#mine');if(n)n.focus();return}
  if(a==='submenu')return subMenu();
  if(a==='home'){subClose();return show('home')}
  if(a==='cmstart')return startCM();
  if(a==='cmend'){show('home');return scrollTo(0,0)}
  if(t.dataset.hday){HSEL=t.dataset.hday;return renderHome()}
  if(t.dataset.hm){HM=[HM[0]+Math.floor((HM[1]+ +t.dataset.hm)/12),(HM[1]+ +t.dataset.hm+12)%12];return renderHome()}
  if(t.dataset.sub){subClose();if(t.dataset.plan==='1'&&!(stateOf(t.dataset.sub).set||{}).exam&&!t.dataset.go)return openOnb({only:t.dataset.sub});return switchSubject(t.dataset.sub,{plan:t.dataset.plan==='1',day:t.dataset.go})}
  if(a==='rdet'){LS.set('study-detail',LS.get('study-detail')==='1'?'':'1');return renderStats()}
  if(a==='hint'){const m=$('#mine');if(m)L.draft=m.value;L.hint=!L.hint;L.hinted=true;return renderLearn()}
  if(a==='tables')return openTables();
  if(a==='sheet')return openSheet();
  if(t.dataset.stab)return openSheet(t.dataset.stab);
  if(a==='part'){const m=$('#mine');if(m)L.draft=m.value;L.part++;renderLearn();const p=document.querySelectorAll('#v-learn .ans.part');if(p.length)p[p.length-1].scrollIntoView({behavior:'smooth',block:'start'});return}
  if(a==='simq'){const add=simList(Q[L.cur.n]).filter(n=>!Q[n].examOnly&&!L.q.some(x=>x.n===n));L.q.splice(0,0,...add.map(n=>({n,p:'recall'})));t.disabled=true;t.textContent='Додадени '+add.length+' задачи по оваа';return}
  if(t.dataset.ttab)return openTables(t.dataset.ttab);
  if(a==='intros')return openIntros();
  if(t.dataset.openi)return openIntros(+t.dataset.openi);
  if(a==='introok'){S.intros[L.cur.n]=1;save();return nextCard()}
  if(a==='introskipsec'){const sec=Q[L.cur.n].s;D.intros.filter(x=>x.s===sec).forEach(x=>S.intros[x.n]=1);L.q=L.q.filter(x=>!(x.p==='intro'&&Q[x.n].s===sec));save();return nextCard()}
  if(a==='introoff'){S.set.intros=false;L.q=L.q.filter(x=>x.p!=='intro');save();return nextCard()}
  if(a==='resetintros'){S.intros={};S.set.intros=true;L={q:[],cur:null,shown:false,write:false};save();return renderSet()}
  if(a==='full')return showFull(L.cur.n,$('#fullbox'));
  if(a==='weak'){L.q=D.questions.map(q=>q.n).filter(inFocus).filter(n=>S.cards[n]&&S.cards[n].s!=='new').sort((x,y)=>weight(y)-weight(x)).slice(0,10).map(n=>({n,p:'recall'}));if(!L.q.length)L.q=D.questions.slice(0,5).map(q=>({n:q.n,p:newPof(q.n)}));return nextCard()}
  if(a==='plan'){P=null;L.plan=true;if(view!=='learn')show('learn');else renderLearn();return scrollTo(0,0)}
  if(a==='plancancel'){P=null;L.plan=false;return renderLearn()}
  if(a==='plango'){L.plan=false;return planGo()}
  if(a==='round'){const td=today();Object.values(S.cards).forEach(c=>{if(c.cd===td)c.cd='';c.cs=0});save();return buildLearn()}
  if(a==='more'){S.newDone=Math.max(0,S.newDone-5);save();return buildLearn()}
  if(a==='tab-test')return show('test');if(a==='tab-learn')return show('learn');
  if(a==='start')return startTest();
  if(a==='pause'){if(T.paused){T.endAt=Date.now()+T.remain;T.paused=false}else{T.remain=T.endAt-Date.now();T.paused=true}saveTest();return renderTest()}
  if(a==='plus'||a==='minus'){const d=(a==='plus'?5:-5)*6e4;if(T.paused)T.remain+=d;else T.endAt+=d;T.min=Math.max(1,T.min+d/6e4);saveTest();return}
  if(a==='submit'){T.used=Math.round((Date.now()-T.start)/6e4);T.phase='review';saveTest();renderTest();return scrollTo(0,0)}
  if(a==='finish')return finishTest();
  if(a==='drop'||a==='new'){T=null;saveTest();return renderTest()}
  if(a==='close')return $('#dlg').close();
  if(a==='export'){const s=JSON.stringify({...S,sub:SUB.id});let ok=true;try{await navigator.clipboard.writeText(s)}catch(x){ok=false}$('#io').innerHTML='<p class="note">'+(ok?'Копирано. Зачувај го текстот некаде (пр. во белешка).':'Копирај го текстот подолу.')+'</p><textarea readonly>'+esc(s)+'</textarea>';return}
  if(a==='import'){$('#io').innerHTML='<p class="note">Залепи резервна копија и потврди.</p><textarea id="imp"></textarea><div class="btns"><button class="b pri" data-act="doimport">Внеси</button></div>';return}
  if(a==='doimport'){try{const o=JSON.parse($('#imp').value);if(!o||o.v!==1||!o.cards)throw 0;if((o.sub||'dv')!==SUB.id){$('#io').insertAdjacentHTML('beforeend','<p class="note" style="color:var(--redt)">Оваа копија е од друг предмет ('+esc((SUBS.find(x=>x.id===(o.sub||'dv'))||{}).name||o.sub)+'). Прво смени го предметот горе.</p>');return}delete o.sub;S=Object.assign(blank(),o);S.set=Object.assign(blank().set,o.set);norm();save();L={q:[],cur:null,shown:false,write:false};renderSet()}catch(x){$('#io').insertAdjacentHTML('beforeend','<p class="note" style="color:var(--redt)">Ова не е валидна резервна копија.</p>')}return}
  if(a==='reset'){if(Date.now()-resetArm>4000){resetArm=Date.now();t.textContent='Притисни повторно за потврда';return}S=blank();S.rs=Date.now();save();L={q:[],cur:null,shown:false,write:false};renderSet();return}
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.closest('#lkeys'))markSug('lkeys','#v-learn .grades');
  if(t.closest('.keys')&&t.closest('#v-test')){tscore(+t.closest('.keys').id.slice(1));saveTest()}
  if(t.id==='snew'){S.set.newPerDay=Math.max(1,Math.min(NQ(),+t.value||10));L={q:[],cur:null,shown:false,write:false};save();const q=$('#qnote');if(q)q.textContent=manualNote()}
  if(t.id==='sgap'){S.set.gap=Math.max(1,Math.min(10,+t.value||3));save()}
  if(t.id==='sex'){if(S.set.exam!==t.value||!S.set.start)S.set.start=today();S.set.exam=t.value;const d=daysTo(t.value);if(d!==null&&d>=0)S.set.cram=d<=1;L={q:[],cur:null,shown:false,write:false};save();renderSet()}
  if(t.id==='tbp'||t.id==='texam'){S.set[t.id]=t.value;save();renderTest()}
  if(t.id==='lfsec'){S.set.fsec=+t.value;save();buildLearn()}
  if(t.id==='snq'){S.set.n=Math.max(1,Math.min(20,+t.value||SUB.test.n));save()}
  if(t.id==='smin'){S.set.min=Math.max(5,Math.min(240,+t.value||SUB.test.min));save()}});
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='sfind'){SFIND=t.value;return paintSheet()}
  if(t.id==='ppct'&&P){P.sel=planDefault(Math.max(1,Math.round(NQ()*t.value/100)));return paintPlan()}
  if(t.id==='pex'&&P){P.exam=t.value;return paintPlan()}
  if(t.dataset.pn&&P){t.checked?P.sel.add(+t.dataset.pn):P.sel.delete(+t.dataset.pn);$('#ppct').value=Math.round(P.sel.size/NQ()*20)*5;return paintPlan()}if(t.dataset.ta&&T){T.ans[t.dataset.ta]=t.value;clearTimeout(t._d);t._d=setTimeout(saveTest,400)}});
document.addEventListener('keydown',e=>{if(view!=='learn'||$('#dlg').open||!L.cur)return;const t=e.target,box=t.type==='checkbox';if(!box&&/TEXTAREA|INPUT|SELECT/.test(t.tagName))return;
  if(!box&&(e.key===' '||e.key==='Enter')){const b=$('[data-act=introok],[data-act=readok],[data-act=part],[data-act=show]');if(b){e.preventDefault();b.click()}}
  if(L.shown&&/^[1-4]$/.test(e.key))gradeLearn(+e.key)});
$('#scrim').addEventListener('click',()=>drawer(false));
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')$('#dlg').close()});

/* ---------- study time: counted while the page is visible and in use (or a test clock runs) ---------- */
let lastAct=Date.now(),hbT=Date.now(),hbSave=Date.now();
['pointerdown','keydown','wheel','touchstart','input'].forEach(ev=>addEventListener(ev,()=>{lastAct=Date.now()},{passive:true,capture:true}));
/* counts: a card in Учење (3 min without input, 15 min for a math card solved on paper), a running test, checking a test (3 min) */
function studying(now){const idle=now-lastAct;if(view==='learn')return!!L.cur&&!L.plan&&idle<(SUB.math||(L.cur&&(trackOf(Q[L.cur.n])||{}).long)?9e5:18e4);if(view==='test'&&T)return T.phase==='run'?!T.paused:T.phase==='review'&&idle<18e4;return false}
let hbDirty=false;
function tickTime(){const now=Date.now(),dt=Math.min(now-hbT,3e4);hbT=now;if(!S||document.hidden||!studying(now))return;dayLog().ms+=dt;hbDirty=true}
setInterval(()=>{tickTime();if(hbDirty&&Date.now()-hbSave>6e4){hbSave=Date.now();hbDirty=false;save()}},15e3);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S){hbDirty=false;save()}}else hbT=Date.now()});
/* hover / focus tooltip for chart marks */
function tipShow(e){const t=e.target.closest&&e.target.closest('[data-tip]'),tp=$('#tip');if(!t){tp.classList.remove('on');return}tp.innerHTML=t.dataset.tip;tp.classList.add('on');const r=t.getBoundingClientRect(),w=tp.offsetWidth,h=tp.offsetHeight;tp.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';tp.style.top=(r.top-h-8<8?r.bottom+8:r.top-h-8)+'px'}
document.addEventListener('pointerover',tipShow);document.addEventListener('focusin',tipShow);document.addEventListener('scroll',()=>$('#tip').classList.remove('on'),{passive:true});

/* ---------- start ---------- */
async function start(hot){await loadOwn();
  if(!SUBS.length){$('#sub').textContent='Нема предмети. Додади папка во subjects и пушти build.mjs.';$('#status').textContent='';return}
  setSubject(SUBS.find(s=>s.id===(hot.sub||LS.get('study-subject')))||SUBS[0]);loadState(hot);
  applyDrawer();paintBox();paintStatus();show(T&&T.phase!=='done'?'test':'home');if(LS.get(MYKEY)===null&&!(T&&T.phase!=='done'))openOnb();
  window.claude?.hot?.snapshot?.(()=>({sub:SUB.id,S,T}));
  connect();syInit()}
/* account storage: one document per subject; Дигитални валути keeps its old name */
const docOf=id=>DB.db.doc('data/users/'+DB.id+'/'+(id==='dv'?'progress':'progress-'+id));
async function connect(){try{const cl=window.claude;if(!cl||!cl.use)return;const u=await cl.use('user'),db=await cl.use('db');if(!u||!db)return;const id=await u.id();if(!id)return;DB={db,id};await syncSubject();
  for(const s of SUBS){if(s.id===SUB.id)continue;const sn=await docOf(s.id).get(),r=sn.exists?sn.data():null;if(r&&r.v===1&&(r.u||0)>(stateOf(s.id).u||0))LS.set(s.id+'-state',JSON.stringify(r))}
  refresh()}catch(e){}}
async function syncSubject(){if(!DB)return;const id=SUB.id;try{const ref=docOf(id),snap=await ref.get();if(SUB.id!==id)return;dbDoc=ref;where='db';
  const r=snap.exists?snap.data():null;
  if(r&&r.v===1&&(r.u||0)>(S.u||0)){S=JSON.parse(JSON.stringify(r));norm();LS.set(id+'-state',JSON.stringify(S));paintBox();if(CM)renderLearn();else{L={q:[],cur:null,shown:false,write:false};show(view)}}
  else if(S.u&&(!r||(r.u||0)<S.u)){pending=true;flush()}
  paintStatus()}catch(e){if(SUB.id===id){dbDoc=null;where='local';if(S)paintStatus()}}}
let booted=false;const boot=h=>{if(booted)return;booted=true;start(h||{}).catch(e=>{console.error(e);$('#sub').textContent='Грешка при вчитување: '+(e&&e.message||e)})};
if(window.claude?.hot?.ready){window.claude.hot.ready(boot);setTimeout(()=>boot(window.claude?.hot?.data??{}),2500)}else boot(window.claude?.hot?.data??{});
}
