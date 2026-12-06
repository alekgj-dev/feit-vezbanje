/* Inserted by build.mjs at the top of app.js's block, so it shares its variables. Phase 1: chosen subjects, where you are with each subject (kolokviumi / exam session), priority.
   Loaded BEFORE app.js: everything here is called later, so it may use app.js globals (S, SUB, SUBS, inSub, …). ---------- */
const MYKEY='study-subjects',BUDKEY='study-budget';
/* the subjects the student picked; nothing picked yet = all of them */
function mySubs(){let v=null;try{v=JSON.parse(localStorage.getItem(MYKEY)||'null')}catch(e){}const l=Array.isArray(v)&&v.length?SUBS.filter(s=>v.includes(s.id)):SUBS;
  return subOrder(l,s=>{try{return((stateOf(s.id).set||{}).stage||{}).mode==='done'}catch(e){return false}})}
const KOLS=['1-ви колоквиум','2-ри колоквиум'],IMPW=[.6,1,1.5],CHW=[1,1.5,3];
/* stage = {mode:'kol', kols:[{date,res},{date,res}], imp} | {mode:'ses', chance:1..3, date, imp} | {mode:'done', imp}; res: null | 'pass' | 'fail' */
const kolIx=g=>g.kols[0]&&g.kols[0].res==='pass'?1:0;
const stDate=g=>!g?'':g.mode==='kol'?(g.kols[kolIx(g)]||{}).date||'':g.mode==='ses'?g.date||'':'';
const sesName=d=>{const m=d?+d.slice(5,7):0;return m===1||m===2?'јануарска сесија':m===6||m===7?'јунска сесија':m===8||m===9?'септемвриска сесија':''};
const newStage=()=>({mode:'kol',kols:[{date:'',res:null},{date:'',res:null}],chance:1,date:'',imp:2});
function normStage(g){g=Object.assign(newStage(),JSON.parse(JSON.stringify(g||{})));while(g.kols.length<2)g.kols.push({date:'',res:null});return g}
/* sections the current kolokvium covers (subject.json "kol"), or null = everything */
function scopeSecs(sub,st){const g=st&&st.set&&st.set.stage;if(!g||g.mode!=='kol'||!sub.kol)return null;return sub.kol[kolIx(g)]||null}
/* inside the current subject: new cards only from the current kolokvium's sections; cards you already saw keep coming back */
function inScope(n){const sc=scopeSecs(SUB,S);if(!sc)return true;const q=Q[n],c=S.cards[n];return !!q&&(sc.includes(q.s)||(!!c&&c.s!=='new'))}
/* weight = importance × chance × closeness, plus the words that explain it */
function wOf(sub,st){const g=(st.set||{}).stage||null,imp=g?g.imp||2:2,ses=!!g&&g.mode==='ses',ch=ses?g.chance||1:1,d=daysTo((st.set||{}).exam||'');
  const cl=d!==null&&d>=0?(d<=7?2:d<=21?1.4:1):1,w=IMPW[imp-1]*CHW[ch-1]*cl;
  const when=d===null?'без датум':d<0?'датумот помина':d===0?'денес':d===1?'утре':'за '+d+' дена';
  let what=!g?cap(exW(sub,st).n):g.mode==='done'?'Положен':g.mode==='kol'?KOLS[kolIx(g)]:['1-ви испит','2-ри испит','3-ти испит'][ch-1];
  const sn=ses?sesName(g.date):'';
  const why=[what,sn,g&&g.mode==='done'?'':when,imp===3?'висока важност':imp===1?'ниска важност':''].filter(Boolean).join(' · ');
  const badge=!g?'':g.mode==='done'?'Положен':ses&&ch===3?'Последна шанса':ses&&ch===2||imp===3?'Висок приоритет':imp===1?'Низок приоритет':'';
  return{w,why,hot:ses&&ch===3,badge,done:!!g&&g.mode==='done'}}
/* a heavier subject finishes its new cards sooner (weight 2 = in half the days, 3 = a third), leaving more days for review */
const front=()=>Math.min(3,Math.max(1,wOf(SUB,S).w));
/* write the stage into the subject's plan: exam type, date, daily new cards. Runs inside the subject (inSub or current). */
function stageSync(){const g=S.set.stage;if(!g||g.mode==='done')return;
  S.set.etype=g.mode==='kol'?'колоквиум':'испит';const date=stDate(g);
  if(date!==S.set.exam||!S.set.planned){S.set.exam=date;S.set.start=today();S.set.planned=true;const d=daysTo(date);S.set.cram=d!==null&&d<=1;S.set.autoNew=true;if(d!==null&&d>1)S.set.newPerDay=Math.max(1,Math.ceil(NP()/(d-1)))}}
/* the plan screen changed the date: keep the stage's date the same */
function stageDate(date){const g=S.set.stage;if(!g)return;if(g.mode==='kol')g.kols[kolIx(g)].date=date;else if(g.mode==='ses')g.date=date}
/* change another subject's saved state (or the current one) */
function editState(sub,fn){const cur=SUB.id;inSub(sub,()=>{fn();if(sub.id===cur)save();else{S.u=Date.now();LS.set(sub.id+'-state',JSON.stringify(S))}})}

/* ---------- first launch / „Предмети и приоритети“ dialog ---------- */
let OB=null;
function openOnb(o){o=o||{};const mine=mySubs(),set=LS.get(MYKEY)!==null;
  const sel=o.only?[o.only]:set?mine.map(s=>s.id):SUBS.filter(s=>Object.keys(stateOf(s.id).cards||{}).length>0).map(s=>s.id);
  OB={cal:{},step:o.only?2:1,sel:sel.length?sel:SUBS.map(s=>s.id),open:o.only||null,only:!!o.only,g:{}};
  /* no stage yet: start from what the plan already has (exam type and date), so nothing is lost */
  SUBS.forEach(s=>{const set=stateOf(s.id).set||{};if(set.stage){OB.g[s.id]=normStage(set.stage);return}
    const g=newStage(),ex=set.exam||'',kol=exW(s,{set}).n==='колоквиум';if(kol)g.kols[0].date=ex;else{g.mode='ses';g.date=ex}OB.g[s.id]=g});
  if(!OB.open)OB.open=OB.sel[0];paintOnb();if(!$('#dlg').open)$('#dlg').showModal()}
const CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const obSeg=(lab,items)=>'<div class="obs seg ctl" role="group" aria-label="'+lab+'">'+items.map(([attr,t,on,cls])=>'<button type="button" '+attr+' aria-pressed="'+!!on+'"'+(cls?' class="'+cls+'"':'')+'>'+t+'</button>').join('')+'</div>';
/* the path of a subject: 0–1 = 1-ви/2-ри колоквиум, 2–4 = 1-ви/2-ри/3-ти испит (3-ти = последна шанса), 5 = положен */
const NSH=['1-ви кол.','2-ри кол.','1-ви исп.','2-ри исп.','3-ти исп.','Положен'];
const NODES=['1-ви колоквиум','2-ри колоквиум','1-ви испит','2-ри испит','3-ти испит','Положен'];
/* what an earlier step on the path shows: 'ok' passed, 'x' failed or missed, 'skip' never needed (passed through both kolokviums) */
const viaKol=g=>g.kols[0].res==='pass'&&g.kols[1].res==='pass';
function markOf(g,i){const nd=nodeOf(g);if(i>=nd)return'';if(i<2)return g.kols[i].res==='pass'?'ok':'x';
  const ch=g.chance||1;if(nd===5&&(viaKol(g)||i-1>ch))return'skip';return nd===5&&i-1===ch?'ok':'x'}
const canPass=g=>g.mode==='ses'||(g.mode==='kol'&&kolIx(g)===1);
const nodeOf=g=>g.mode==='done'?5:g.mode==='ses'?1+(g.chance||1):kolIx(g);
function setNode(g,i){if(i===5){g.mode='done';return}if(i>=2){g.mode='ses';g.chance=i-1;if(g.kols[0].res!=='fail'&&g.kols[1].res!=='fail')g.kols[kolIx(g)].res='fail';return}
  g.mode='kol';g.kols[0].res=i===1?'pass':null;g.kols[1].res=null}
function setDate(g,d){if(g.mode==='kol')g.kols[kolIx(g)].date=d;else if(g.mode==='ses')g.date=d}
const MONS=['Јануари','Февруари','Март','Април','Мај','Јуни','Јули','Август','Септември','Октомври','Ноември','Декември'];
const stOf=g=>({set:{stage:g,exam:stDate(g),etype:g.mode==='kol'?'колоквиум':'испит'}});
function obShares(){const subs=SUBS.filter(s=>OB.sel.includes(s.id)),w=subs.map(s=>{const r=wOf(s,stOf(OB.g[s.id]));return r.done?0:r.w}),W=w.reduce((a,b)=>a+b,0)||1;const o={};subs.forEach((s,i)=>o[s.id]=Math.round(w[i]/W*100));return o}
function obCal(s,g){const d=stDate(g),td=today(),c=OB.cal[s.id]||(OB.cal[s.id]=d?[+d.slice(0,4),+d.slice(5,7)-1]:[+td.slice(0,4),+td.slice(5,7)-1]),[y,m]=c;
  const others={};SUBS.filter(x=>OB.sel.includes(x.id)&&x.id!==s.id).forEach(x=>{const k=stDate(OB.g[x.id]);if(k)others[k]=x.color});
  const first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();let cells='';for(let i=0;i<first;i++)cells+='<span></span>';
  for(let k=1;k<=n;k++){const key=y+'-'+pad(m+1)+'-'+pad(k),on=key===d,past=key<td;
    cells+='<button type="button" class="kday'+(on?' on':'')+(key===td?' tdy':'')+(past?' past':'')+'" data-obday="'+s.id+':'+key+'" aria-pressed="'+on+'" aria-label="'+esc(dLabel(key))+(others[key]?', рок по друг предмет':'')+'"'+(past?' disabled':'')+'>'+k+'<i'+(others[key]&&!on?' style="background:'+others[key]+'"':'')+'></i></button>'}
  return'<div class="kcal"><div class="kcalh"><b>'+MON_(m)+' '+y+'</b><button type="button" data-obcm="'+s.id+':-1" aria-label="Претходен месец">‹</button><button type="button" data-obcm="'+s.id+':1" aria-label="Следен месец">›</button></div>'+
    '<div class="kwd">'+['П','В','С','Ч','П','С','Н'].map(x=>'<i>'+x+'</i>').join('')+'</div><div class="kgrid">'+cells+'</div>'+
    '<p class="note">'+(d?dLabel(d)+' · '+(daysTo(d)===0?'денес':daysTo(d)===1?'утре':'за '+daysTo(d)+' дена')+' · <button type="button" class="klink" data-obday="'+s.id+':">Без датум</button>':'Допри го денот.')+(Object.keys(others).length?' Точките се рокови по другите предмети.':'')+'</p></div>'}
const MON_=m=>MONS[m];
function obCard(s,sh){const g=OB.g[s.id],nd=nodeOf(g),w=wOf(s,stOf(g)),sc=scopeSecs(s,stOf(g));
  const vis=NODES.map((l,i)=>i).filter(i=>markOf(g,i)!=='skip');
  const path='<div class="kpath" role="group" aria-label="Каде си со предметот" style="--n:'+vis.length+'">'+vis.map(i=>{const l=NODES[i],mk=markOf(g,i),cls=i<nd?'past '+mk:i===nd?(i===4?'now hot':'now'):(i===5&&!canPass(g)?'lock':'');
    return'<button type="button" class="knode '+cls+'" data-obn="'+s.id+':'+i+'" aria-pressed="'+(i===nd)+'"'+(cls==='lock'?' aria-disabled="true" title="Прво дојди до испит или положи го 1. колоквиум"':'')+'><span>'+(mk==='ok'?'✓':mk==='x'?'✕':i===5?'★':'')+'</span><small><i class="kl">'+l+'</i><i class="ks1">'+NSH[i]+'</i></small></button>'}).join('')+'</div>';
  const imp=[['Може да чека','ќе го полагам кога ќе стигнам'],['Нормално','како и другите'],['Мора да го положам','му давам предност']].map(([t,x],i)=>{const on=(g.imp||2)===i+1;
    return'<button type="button" class="kimp" data-obi="'+s.id+':'+(i+1)+'" aria-pressed="'+on+'"><span class="kbars">'+[0,1,2].map(j=>'<i class="'+(j<=i?'f':'')+'"></i>').join('')+'</span><span><b>'+t+'</b><small>'+x+'</small></span></button>'}).join('');
  const when=nd<2?NODES[nd]:'испитот';
  return'<section class="ksd"><div class="ksh">'+sdot(s)+'<h3>'+esc(s.name)+'</h3>'+(w.badge?'<em class="obb'+(w.hot?' hot':w.badge==='Низок приоритет'||w.done?' low':'')+'">'+w.badge+'</em>':'')+'</div>'+
    '<p class="kcap">ПАТОТ НА ПРЕДМЕТОТ</p>'+path+(OB.conf===s.id?'<div class="kconf"><b>Го положи '+esc(s.name)+'?</b><span class="note">Предметот ќе се означи како положен и повеќе нема да добива време.</span><div><button class="b pri" data-obok="'+s.id+'">Да, положив!</button><button class="b" data-obno="1">Не уште</button></div></div>':'')+
    (nd===5?'<p class="note kdone">Честитки! Предметот повеќе не добива време во „Учи сè“.</p>':
    '<div class="kcols"><div><p class="kcap">КОГА Е '+esc(when.toUpperCase())+'?</p>'+obCal(s,g)+(sc?'<p class="note">Сега учиш само: '+sc.map(i=>esc(secS(s.sections[i]))).join(', ')+'.</p>':'')+'</div>'+
    '<div><p class="kcap">КОЛКУ ТИ Е ВАЖЕН?</p><div class="kimps">'+imp+'</div><div class="kshare">Денес добива <b>'+(sh[s.id]||0)+'%</b> од времето за учење.</div></div></div>')+'</section>'}
const kres=(g,ok)=>{if(g.mode==='kol'){const k=kolIx(g);g.kols[k].res=ok?'pass':'fail';if(!ok){g.mode='ses';g.chance=1;g.date=''}else if(k===1)g.mode='done'}else if(g.mode==='ses'){if(ok)g.mode='done';else{g.chance=Math.min(3,(g.chance||1)+1);g.date=''}}};
/* the plan screen shows where you are (from „Каде си“) instead of asking the exam type and date again */
function whereHTML(){const g=normStage(S.set.stage),d=S.set.exam,nd=g.mode==='done'?5:g.mode==='ses'?1+(g.chance||1):kolIx(g),k=d?daysTo(d):null;
  return'<div class="pwhere"><div><span class="note">Каде си</span><b>'+NODES[nd]+(d?' · '+esc(dLabel(d))+' · '+(k<0?'поминат':k===0?'денес':k===1?'утре':'за '+k+' дена'):' · без датум')+'</b></div><button class="b sm" data-act="kade">Смени</button></div>'}
/* subject order (drag in „Каде си“), passed ones last; passed ones can be hidden under „Положени“ */
const ORDKEY='study-order',HIDKEY='study-hidden';
const lsArr=k=>{try{const v=JSON.parse(LS.get(k)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}};
function subOrder(list,isDone){const o=lsArr(ORDKEY),ix=s=>{const i=o.indexOf(s.id);return i<0?1e3+SUBS.indexOf(s):i};
  return list.slice().sort((a,b)=>(isDone(a)-isDone(b))||ix(a)-ix(b))}
const obDoneOf=s=>OB.g[s.id].mode==='done';
const obHidden=s=>obDoneOf(s)&&lsArr(HIDKEY).includes(s.id);
function obOrdered(){return subOrder(SUBS.filter(s=>OB.sel.includes(s.id)),obDoneOf)}
function obRow(s,sh){const g=OB.g[s.id],nd=nodeOf(g),hot=nd===4,hid=obHidden(s);
  return'<div class="ksw" data-kid="'+s.id+'"><span class="kgrip" aria-hidden="true" title="Повлечи за да го смениш редоследот"><svg viewBox="0 0 8 14" width="8" height="14" fill="currentColor"><circle cx="1.5" cy="2" r="1.4"/><circle cx="6.5" cy="2" r="1.4"/><circle cx="1.5" cy="7" r="1.4"/><circle cx="6.5" cy="7" r="1.4"/><circle cx="1.5" cy="12" r="1.4"/><circle cx="6.5" cy="12" r="1.4"/></svg></span><button type="button" class="ksr'+(OB.open===s.id?' on':'')+'" data-obo="'+s.id+'" aria-current="'+(OB.open===s.id)+'"><span class="ksr1">'+sdot(s)+'<b>'+esc(s.name)+'</b><em class="'+(hot?'hot':'')+'">'+(nd===5?'✓':(sh[s.id]||0)+'%')+'</em></span><span class="ksr2">'+[0,1,2,3,4].filter(i=>markOf(g,i)!=='skip').map(i=>'<i class="'+(i<nd?'p '+markOf(g,i):i===nd?(hot?'h':'n'):'')+'"></i>').join('')+'<small class="'+(hot?'hot':'')+'">'+NODES[nd]+'</small></span></button>'+
    (nd===5?'<button type="button" class="kshide" data-obhide="'+s.id+'">'+(hid?'Покажи':'Скриј')+'</button>':'')+'</div>'}
function obList(sh){const all=obOrdered(),vis=all.filter(s=>!obHidden(s)),hid=all.filter(obHidden);
  return'<nav class="ksl" aria-label="Предмети">'+vis.map(s=>obRow(s,sh)).join('')+
    (hid.length?'<button type="button" class="kshid" data-obshow="1" aria-expanded="'+!!OB.showHid+'">Положени ('+hid.length+')</button>'+(OB.showHid?hid.map(s=>obRow(s,sh)).join(''):''):'')+'</nav>'}
/* drag to reorder: mouse drags the row (after 6px), touch drags from the ⋮⋮ grip */
let DRG=null,DRGclick=false;
document.addEventListener('pointerdown',e=>{if(!OB||e.button>0)return;const w=e.target.closest('.ksl .ksw');if(!w||e.target.closest('.kshide'))return;
  const grip=!!e.target.closest('.kgrip');if(e.pointerType!=='mouse'&&!grip)return;
  DRG={w,list:w.parentNode,row:getComputedStyle(w.parentNode).flexDirection==='row',x:e.clientX,y:e.clientY,on:false,id:e.pointerId};if(grip){e.preventDefault();drgStart()}});
function drgStart(){DRG.on=true;DRG.w.classList.add('drag');DRG.list.classList.add('dragging');try{DRG.w.setPointerCapture(DRG.id)}catch(e){}}
document.addEventListener('pointermove',e=>{if(!DRG||e.pointerId!==DRG.id)return;const d=DRG.row?e.clientX-DRG.x:e.clientY-DRG.y;
  if(!DRG.on){if(Math.abs(d)<6)return;drgStart()}e.preventDefault();
  const p=DRG.row?e.clientX:e.clientY,sib=[...DRG.list.querySelectorAll(':scope>.ksw')].filter(x=>x!==DRG.w&&!obHidden(SUBS.find(s=>s.id===x.dataset.kid)));
  const before=sib.find(x=>{const r=x.getBoundingClientRect();return p<(DRG.row?r.left+r.width/2:r.top+r.height/2)});
  if(before){if(before.previousElementSibling!==DRG.w)DRG.list.insertBefore(DRG.w,before)}else{const last=sib[sib.length-1];if(last&&last.nextElementSibling!==DRG.w)last.after(DRG.w)}},{passive:false});
function drgEnd(){if(!DRG)return;const d=DRG;DRG=null;if(!d.on)return;d.w.classList.remove('drag');d.list.classList.remove('dragging');DRGclick=true;setTimeout(()=>DRGclick=false,0);
  const ids=[...d.list.querySelectorAll(':scope>.ksw')].map(x=>x.dataset.kid),old=lsArr(ORDKEY).filter(x=>!ids.includes(x));LS.set(ORDKEY,JSON.stringify([...ids,...old]));paintOnb()}
document.addEventListener('pointerup',drgEnd);document.addEventListener('pointercancel',drgEnd);
document.addEventListener('click',e=>{if(DRGclick&&e.target.closest('.ksl')){e.stopPropagation();e.preventDefault()}},true);
function paintOnb(){const c=$('#dlgc');let h;
  if(OB.step===1){h='<div class="ob"><p class="obk">'+(LS.get(MYKEY)===null?'ДОБРЕДОЈДЕ ВО ВЕЖБАЊЕ · ЧЕКОР 1 ОД 2':'ЧЕКОР 1 ОД 2')+'</p><h2>Кои предмети ги имаш?</h2><p class="note">Ќе ги гледаш само овие. Можеш да ги смениш подоцна во Поставки.</p><div class="obl">'+
    SUBS.map(s=>{const on=OB.sel.includes(s.id),n=lOf(s.id).length;return'<button type="button" class="obr" data-obt="'+s.id+'" aria-pressed="'+on+'">'+sdot(s)+'<span><b>'+esc(s.name)+'</b><small>'+n+' '+(s.math?'задачи':'прашања')+'</small></span><i class="obx">'+CHK+'</i></button>'}).join('')+
    '<button type="button" class="obr obadd" data-wiz>+ Додај предмет</button></div><div class="btns"><button class="b pri" data-ob="next"'+(OB.sel.length?'':' disabled')+'>Понатаму со '+OB.sel.length+' '+(OB.sel.length===1?'предмет':'предмети')+'</button></div></div>'}
  else{const subs=SUBS.filter(s=>OB.sel.includes(s.id));h='<div class="ob">'+(OB.only?'':'<p class="obk">ЧЕКОР 2 ОД 2</p>')+'<h2>'+(OB.only?'Каде си со предметот?':'Каде си со предметите?')+'</h2><p class="note">Допри каде си на патот. Од ова зависи колку време добива секој предмет.</p>'+(()=>{const sh=obShares(),cur=subs.find(x=>x.id===OB.open&&(OB.only||!obHidden(x)||OB.showHid))||obOrdered().find(x=>!obHidden(x))||subs[0];OB.open=cur.id;return'<div class="ks'+(OB.only?' one':'')+'">'+(OB.only?'':obList(sh))+obCard(cur,sh)+'</div>'})()+
    '<div class="btns">'+(OB.only?'':'<button class="b" data-ob="back">Назад</button>')+'<button class="b pri" data-ob="done">Готово</button></div></div>'}
  c.innerHTML=h;$('#dlg').classList.toggle('wide',OB.step===2)}
function obDone(){if(!OB.only)LS.set(MYKEY,JSON.stringify(OB.sel));
  SUBS.filter(s=>OB.sel.includes(s.id)).forEach(s=>editState(s,()=>{S.set.stage=OB.g[s.id];stageSync()}));
  OB=null;$('#dlg').close();if(!mySubs().some(s=>s.id===SUB.id))enterSub(mySubs()[0]);
  if(view==='home')renderHome();else show(view)}
/* ---------- a kolokvium / exam date passed: ask how it went ---------- */
function outcomesHTML(){return mySubs().map(s=>{const st=stateOf(s.id),g=(st.set||{}).stage,d=stDate(g);if(!g||g.mode==='done'||!d||daysTo(d)>=0)return'';
  const what=g.mode==='kol'?KOLS[kolIx(g)]:'испитот';
  return'<div class="panel ocq"><div><h3>Како помина '+what+' по '+esc(s.name)+'?</h3><p class="note">'+DMY(d)+' · од ова зависи што учиш понатаму.</p></div><div class="btns"><button class="b pri" data-oc="'+s.id+':pass">Положив</button><button class="b" data-oc="'+s.id+':fail">Паднав</button></div></div>'}).join('')}
function outcome(id,ok){const s=SUBS.find(x=>x.id===id);if(!s)return;let ask=false;
  editState(s,()=>{const g=normStage(S.set.stage);
    if(g.mode==='kol'){const i=kolIx(g);g.kols[i].res=ok?'pass':'fail';if(!ok){g.mode='ses';g.chance=1;g.date='';ask=true}else if(i===1)g.mode='done'}
    else if(g.mode==='ses'){if(ok)g.mode='done';else{g.chance=Math.min(3,(g.chance||1)+1);g.date='';ask=true}}
    S.set.stage=g;if(g.mode==='done'){S.set.exam=''}else stageSync()});
  if(ask)openOnb({only:id});else{renderHome();if(stateOf(id).set.stage.mode==='done')celebrate()}}

/* ---------- „Учи сè за денес“: time split by weight ---------- */
/* "2:30", "2ч 30", "1.5 ч", "90 мин", "2" (≤12 = hours, otherwise minutes) → minutes, 15–1440, rounded to 5 */
function parseTime(x){x=String(x).trim().toLowerCase().replace(',','.');if(!x)return 0;let m,v=0;
  if(m=x.match(/^(\d{1,2}):(\d{1,2})$/))v=+m[1]*60+ +m[2];
  else if(m=x.match(/^(\d+(?:\.\d+)?)\s*(?:ч|h)\D*(\d+)?/))v=+m[1]*60+(+m[2]||0);
  else if(m=x.match(/^(\d+)\s*(?:м|m)/))v=+m[1];
  else if(/^\d+(?:\.\d+)?$/.test(x))v=+x<=12?+x*60:+x;
  if(!v)return 0;return Math.max(15,Math.min(1440,Math.round(v/5)*5))}
const lastH=()=>{const v=+(LS.get('study-budh')||0);return v>=15&&v<=1440?v:120};
/* any number of minutes; the presets are only shortcuts, „Свое“ = anything else (steps of 30 min) */
const budget=()=>{const v=+(LS.get(BUDKEY)||0);return v>=0&&v<=1440?v:0};
/* each subject gets budget × w/Σw minutes: due reviews first, then new; leftover goes on by weight. 0 = everything. */
function cmAlloc(ls,B){const RM=estMin(0,1),NM=estMin(1,0),W=ls.reduce((a,x)=>a+x.w,0)||1;
  const out=ls.map(x=>({...x,revAll:x.rev.length,nwAll:x.nw.length,r:x.rev.length,n:x.nw.length}));
  if(B){out.forEach(x=>{const b=B*x.w/W;x.r=Math.min(x.revAll,Math.floor(b/RM));x.n=Math.min(x.nwAll,Math.floor((b-x.r*RM)/NM))});
    let extra=B-out.reduce((a,x)=>a+x.r*RM+x.n*NM,0);out.forEach(x=>{while(extra>=RM&&x.r<x.revAll){x.r++;extra-=RM}while(extra>=NM&&x.n<x.nwAll){x.n++;extra-=NM}})}
  return out.map(x=>({...x,rev:x.rev.slice(0,x.r),nw:x.nw.slice(0,x.n),min:Math.round(x.r*RM+x.n*NM)}))}
/* cards per block: the heavier the subject, the longer its blocks */
const blockOf=(x,ls)=>{const mx=Math.max(...ls.map(y=>y.w));return Math.max(2,Math.round(8*x.w/mx))};
function cmOrder(ls){const ord=[],left=ls.map(x=>({x,k:x.rev.length+x.nw.length}));for(let i=0;i<4&&ord.length<6;i++)left.forEach(o=>{if(o.k>0&&ord.length<6){const t=Math.min(o.k,blockOf(o.x,ls));ord.push(o.x.short+' '+t);o.k-=t}});return ord}
const shortName=s=>s.short||s.name.split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,4);
function cmCardHTML(){const ls=cmLists(),ok=ls.filter(x=>x.ok),cr=ls.filter(x=>x.cram);if(!ok.length&&!cr.length)return'';
  const B=budget(),use=cmAlloc(ok,B),act=use.filter(x=>x.rev.length+x.nw.length),cnt=act.reduce((a,x)=>a+x.rev.length+x.nw.length,0),T=act.reduce((a,x)=>a+x.min,0)||1,W=ok.reduce((a,x)=>a+x.w,0)||1;
  const cut=use.filter(x=>x.r<x.revAll||x.n<x.nwAll);
  let h='<div class="panel cmw"><div class="cmtop"><div><h3>Учи сè за денес</h3><p class="note">'+(cnt?cnt+' картички · околу '+hm(T*6e4):'Нема картички на ред.')+(cr.length?'<br>Cram mode се учи посебно: '+cr.map(x=>esc(x.name)).join(', ')+'.':'')+'</p></div>'+
    '<div class="cmbud"><span class="note">Колку време имаш?</span><span class="cmcus"><span class="cmstep'+(B?'':' off')+'"><button class="pst" data-budd="-15" aria-label="15 минути помалку">−</button><button type="button" class="cmtime" data-act="cmedit" aria-label="Внеси време">'+hm((B||lastH())*6e4)+'</button><button class="pst" data-budd="15" aria-label="15 минути повеќе">+</button></span><button class="b sm cmall'+(B?'':' on')+'" data-act="cmall" aria-pressed="'+!B+'">Сè по план</button></span></div>'+(cnt?'<button class="b pri" data-act="cmstart">Започни</button>':'')+'</div>';
  const open=LS.get('study-cmopen')==='1';
  if(cnt)h+='<div class="cmbar" aria-hidden="true">'+act.map(x=>'<i style="width:'+(x.min/T*100).toFixed(1)+'%;background:'+x.color+'"></i>').join('')+'</div><button class="cmtog" data-act="cmtog" aria-expanded="'+open+'">'+(open?'Скриј детали':'Што има денес по предмети')+'</button>';
  if(!open)return h+'</div>';
  if(cnt){h+='<div class="cmrows">'+
    use.map(x=>'<div class="cmr"><span class="cmn2">'+'<i class="sdot" style="background:'+x.color+'"></i><span><b>'+esc(x.name)+'</b><small class="'+(x.hot?'hot':'')+'">'+esc(x.why)+'</small></span></span><span class="cmnum"><b>'+Math.round(x.w/W*100)+'%</b><span>'+x.r+(x.r<x.revAll?' од '+x.revAll:'')+' повт.</span><span>'+x.n+(x.n<x.nwAll?' од '+x.nwAll:'')+(x.n===1&&x.nwAll<=1?' нова':' нови')+'</span><span>'+(x.min?hm(x.min*6e4):'–')+'</span></span></div>').join('')+'</div>'+
    '<p class="note cmord"><b>Редослед:</b> '+cmOrder(act).join(' → ')+(act.length>1?' … (поголема тежина = подолги блокови)':'')+'</p>'}
  const over=ok.filter(x=>x.nwAll>=60);if(over.length)h+='<p class="note cmcut">Премногу нови на ден: '+over.map(x=>x.short+' '+x.nwAll).join(', ')+'. Додај денови или намали обем во План.</p>';
  if(cut.length&&B)h+='<p class="note cmcut">Одложени за утре: '+cut.map(x=>x.short+' '+(x.revAll-x.r+x.nwAll-x.n)).join(', ')+' картички.</p>';
  return h+'</div>'}

/* ---------- events (app.js ignores these attributes) ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.act==='onb'){subClose();return openOnb()}
  if(t.dataset.act==='kade'){subClose();return openOnb({only:SUB.id})}
  if(t.dataset.act==='cmall'){LS.set(BUDKEY,String(budget()?0:lastH()));return renderHome()}
  if(t.dataset.budd){const v=Math.max(15,Math.min(1440,(budget()||lastH())+ +t.dataset.budd));LS.set(BUDKEY,String(v));LS.set('study-budh',String(v));return renderHome()}
  if(t.dataset.act==='cmedit'){const i=document.createElement('input');i.className='cmin';i.inputMode='text';const cur=budget()||lastH();i.value=Math.floor(cur/60)+':'+pad(cur%60);const tip=document.createElement('span');tip.className='cmhint';tip.setAttribute('role','tooltip');tip.textContent='Напиши време: 2:30 · 90 мин · 1.5 ч';t.closest('.cmstep').appendChild(tip);i.setAttribute('aria-label','Колку време имаш (на пр. 2:30, 90 мин, 1.5 ч)');t.replaceWith(i);i.focus();i.select();
    let done=false;const fin=ok=>{if(done)return;done=true;const v=ok?parseTime(i.value):0;if(v){LS.set(BUDKEY,String(v));LS.set('study-budh',String(v))}renderHome()};
    i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fin(true)}if(e.key==='Escape'){e.preventDefault();fin(false)}});i.addEventListener('blur',()=>fin(true));return}
  if(t.dataset.act==='cmtog'){LS.set('study-cmopen',LS.get('study-cmopen')==='1'?'':'1');return renderHome()}
  if(t.dataset.oc){const[id,r]=t.dataset.oc.split(':');return outcome(id,r==='pass')}
  if(!OB)return;
  if(t.dataset.obt){const id=t.dataset.obt;OB.sel=OB.sel.includes(id)?OB.sel.filter(x=>x!==id):[...OB.sel,id];return paintOnb()}
  if(t.dataset.ob==='next'){if(!OB.sel.length)return;OB.step=2;if(!OB.sel.includes(OB.open))OB.open=OB.sel[0];paintOnb();return $('#dlg').scrollTo?.(0,0)}
  if(t.dataset.ob==='back'){OB.step=1;return paintOnb()}
  if(t.dataset.ob==='done')return obDone();
  if(t.dataset.obo){OB.open=t.dataset.obo;OB.conf=null;return paintOnb()}
  if(t.dataset.obhide){const h=lsArr(HIDKEY),id=t.dataset.obhide;LS.set(HIDKEY,JSON.stringify(h.includes(id)?h.filter(x=>x!==id):[...h,id]));return paintOnb()}
  if(t.dataset.obshow){OB.showHid=!OB.showHid;return paintOnb()}
  if(t.dataset.obn){const[id,i]=t.dataset.obn.split(':'),g=OB.g[id];if(+i===5){if(!canPass(g)||g.mode==='done')return;OB.conf=id;return paintOnb()}OB.conf=null;setNode(g,+i);return paintOnb()}
  if(t.dataset.obok){const g=OB.g[t.dataset.obok];OB.conf=null;if(g.mode==='kol')g.kols[1].res='pass';g.mode='done';paintOnb();return celebrate()}
  if(t.dataset.obno){OB.conf=null;return paintOnb()}
  if(t.dataset.obday!==undefined){const[id,d]=t.dataset.obday.split(':');setDate(OB.g[id],d||'');if(d)OB.cal[id]=[+d.slice(0,4),+d.slice(5,7)-1];return paintOnb()}
  if(t.dataset.obcm){const[id,st]=t.dataset.obcm.split(':'),c=OB.cal[id];c[1]+= +st;if(c[1]<0){c[1]=11;c[0]--}if(c[1]>11){c[1]=0;c[0]++}return paintOnb()}
  const pv=k=>{const[id,v]=t.dataset[k].split(':');return[OB.g[id],v]};
  if(t.dataset.obi){const[g,v]=pv('obi');g.imp=+v;return paintOnb()}});
document.addEventListener('close',e=>{if(e.target.id==='dlg'){OB=null;e.target.classList.remove('wide')}},true);

/* Passed a subject: a short chime and confetti (no confetti with reduced motion) */
function celebrate(){
  try{const A=window.AudioContext||window.webkitAudioContext,c=new A();[523.25,659.25,783.99,1046.5,1318.5].forEach((f,k)=>{const t=c.currentTime+k*.11,o=c.createOscillator(),v=c.createGain();o.type='triangle';o.frequency.value=f;
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.22,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+(k===4?.9:.35));o.connect(v).connect(c.destination);o.start(t);o.stop(t+1)})}catch(e){}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const cv=document.createElement('canvas'),dl=document.querySelector('dialog[open]');cv.className='confetti';cv.setAttribute('aria-hidden','true');(dl||document.body).appendChild(cv);
  const R=devicePixelRatio,W=cv.width=innerWidth*R,H=cv.height=innerHeight*R,x=cv.getContext('2d'),C=['#0a84ff','#ff453a','#ffd60a','#30d158','#bf5af2','#ff9f0a','#64d2ff'],P=[];
  const pt=CPT&&performance.now()-CPT[2]<1500?CPT:[innerWidth/2,innerHeight/2],ox=pt[0]*R,oy=pt[1]*R;
  for(let i=0;i<420;i++){const a=Math.random()*Math.PI*2,sp=(8+Math.random()*34)*R;
    P.push({x:ox,y:oy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-4*R,r:Math.random()*6,vr:(Math.random()-.5)*.4,w:(6+Math.random()*6)*R,h:(3+Math.random()*4)*R,c:C[i%C.length]})}
  const t0=performance.now();(function f(now){const k=(now-t0)/1000;x.clearRect(0,0,W,H);
    P.forEach(p=>{p.vy+=.3*R;p.vx*=.975;p.vy*=.975;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.globalAlpha=Math.max(0,1-Math.max(0,k-2.6)/1.2);x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()});
    if(k<3.8)requestAnimationFrame(f);else cv.remove()})(t0)}
/* where the last tap was, so confetti bursts from the button that was pressed */
let CPT=null;document.addEventListener('pointerdown',e=>{CPT=[e.clientX,e.clientY,performance.now()]},true);
