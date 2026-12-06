/* Помодоро: own state in localStorage 'study-pomo', independent of subjects.
   The timer stores the end timestamp (not a counter), so it survives reloads and sleeping tabs. */
(()=>{
const KEY='study-pomo',DEF={work:25,brk:5,lng:15,rounds:4,sound:true,hide:true};
const PRE=[[25,5,15],[50,10,20],[90,15,30]];
const LIM={work:[5,120,5],brk:[1,30,1],lng:[5,60,5],rounds:[2,8,1]};
const RING=282.74;
let P=load(),tick=null,open=false;
function load(){let p=null;try{p=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  p=p&&typeof p==='object'?p:{};p.set=Object.assign({},DEF,p.set||{});p.days=p.days||{};
  if(!['work','brk','lng'].includes(p.phase))p.phase='work';p.round=p.round||1;p.run=!!p.run;return p}
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}}
const $p=s=>document.querySelector(s);
const day=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const len=ph=>(ph==='work'?P.set.work:ph==='brk'?P.set.brk:P.set.lng)*6e4;
const left=()=>P.run?Math.max(0,P.end-Date.now()):(P.left??len(P.phase));
const clock=ms=>{const s=Math.ceil(ms/1e3);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const active=()=>P.run||(P.left!=null&&P.left<len(P.phase));
function logFocus(ms,done){if(P.phase!=='work'||ms<3e4)return;const d=P.days[day()]||(P.days[day()]={min:0,rounds:0});d.min+=ms/6e4;if(done)d.rounds++;
  const ks=Object.keys(P.days).sort();while(ks.length>120)delete P.days[ks.shift()]}
function start(){if(P.run)return;P.end=Date.now()+left();P.run=true;P.left=null;askNotify();save();loop();paint()}
function pause(){if(!P.run)return;P.left=left();P.run=false;save();paint()}
/* finish the current phase: log focus time, go to the next phase. A break starts by itself; focus waits for you. */
function next(done){const spent=len(P.phase)-left();logFocus(spent,done);
  if(P.phase==='work'){P.phase=P.round>=P.set.rounds?'lng':'brk'}else{P.round=P.phase==='lng'?1:P.round+1;P.phase='work'}
  P.left=null;P.run=false;if(done&&P.phase!=='work')start();else{save();paint()}}
function reset(){logFocus(len(P.phase)-left(),false);P.run=false;P.left=null;save();paint()}
function stop(){reset();P.phase='work';P.round=1;save();paint()}
function finish(){const was=P.phase;next(true);if(P.set.sound)beep();
  notify(was==='work'?'Готов круг. Време за пауза.':'Паузата заврши. Продолжи со учење.')}
function loop(){clearInterval(tick);tick=setInterval(()=>{if(P.run&&left()<=0)finish();paint();if(!P.run&&!open)clearInterval(tick)},1000)}
function beep(){try{const A=window.AudioContext||window.webkitAudioContext,c=new A();[0,.35,.7].forEach(t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,c.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t+.25);o.connect(g).connect(c.destination);o.start(c.currentTime+t);o.stop(c.currentTime+t+.3)})}catch(e){}}
function askNotify(){try{if(P.set.sound&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}
function notify(t){try{if(P.set.sound&&'Notification'in window&&Notification.permission==='granted'&&document.hidden)new Notification('Помодоро',{body:t})}catch(e){}}
const today=()=>P.days[day()]||{min:0,rounds:0};
const PH={work:'Фокус',brk:'Кратка пауза',lng:'Долга пауза'};
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9.5 2.5h5"/></svg>';
function paintChip(){const b=$p('#pomob');if(!b)return;const on=active(),brk=P.phase!=='work',f=1-left()/len(P.phase);
  b.classList.toggle('on',on);b.classList.toggle('brk',on&&brk);b.setAttribute('aria-expanded',open?'true':'false');
  b.setAttribute('aria-label',on?'Помодоро: '+PH[P.phase]+', остануваат '+clock(left()):'Помодоро');
  b.innerHTML=on?'<svg class="mini" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14" pathLength="100"/><circle class="v" cx="18" cy="18" r="14" pathLength="100" stroke-dasharray="100" stroke-dashoffset="'+(100*(1-f)).toFixed(1)+'"/></svg><span>'+clock(left())+'</span>':ICON;
  const t=document.title.replace(/^\d\d:\d\d · /,'');document.title=P.run?clock(left())+' · '+t:t}
function sheet(){const s=P.set,l=left(),f=1-l/len(P.phase),d=today(),cur=PRE.findIndex(p=>p[0]===s.work&&p[1]===s.brk&&p[2]===s.lng);
  const step=(k,lab,u)=>'<div class="prow"><span>'+lab+'</span><button class="pst" data-pd="'+k+'" aria-label="'+lab+' помалку">−</button><b>'+s[k]+u+'</b><button class="pst" data-pi="'+k+'" aria-label="'+lab+' повеќе">+</button></div>';
  return '<div class="phd"><b>Помодоро</b><span class="pph'+(P.phase!=='work'?' brk':'')+'">'+PH[P.phase]+' · круг '+P.round+' од '+s.rounds+'</span><button class="pcl" data-pomo="close" aria-label="Затвори">×</button></div>'+
  '<div class="pring'+(P.phase!=='work'?' brk':'')+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="v" cx="50" cy="50" r="45" stroke-dasharray="'+RING+'" stroke-dashoffset="'+(RING*(1-f)).toFixed(2)+'"/></svg><span class="ptime">'+clock(l)+'</span></div>'+
  '<div class="pctl"><button class="pround" data-pomo="reset" aria-label="Почни го кругот одново"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5M4 4v4.5h4.5"/></svg></button>'+
  '<button class="b pri pgo" data-pomo="'+(P.run?'pause':'start')+'">'+(P.run?'Пауза':active()?'Продолжи':'Почни')+'</button>'+
  '<button class="pround" data-pomo="skip" aria-label="Прескокни"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5l9 7-9 7zM18 5v14"/></svg></button></div>'+
  '<div class="ppre">'+PRE.map((p,i)=>'<button data-pp="'+i+'" class="'+(cur===i?'on':'')+'"><b>'+p[0]+' мин</b><span>пауза '+p[1]+'</span></button>').join('')+'<button data-pp="c" class="'+(cur<0?'on':'')+'"><b>Свое</b><span>'+s.work+' / '+s.brk+'</span></button></div>'+
  '<div class="pset">'+step('work','Фокус',' мин')+step('brk','Кратка пауза',' мин')+step('lng','Долга пауза',' мин')+step('rounds','Круга до долга пауза','')+'</div>'+
  '<label class="pck"><input type="checkbox" data-pk="sound"'+(s.sound?' checked':'')+'> Звук и известување на крај</label>'+
  '<label class="pck"><input type="checkbox" data-pk="hide"'+(s.hide?' checked':'')+'> За време на пауза скриј ги картичките</label>'+
  (P.phase!=='work'||active()?'<button class="pstop" data-pomo="stop">Исклучи го тајмерот</button>':'')+
  '<p class="pnote">Денес: '+d.rounds+' '+(d.rounds===1?'круг':'круга')+' · '+Math.round(d.min)+' мин фокус. Се брои во Статистика.</p>'}
function paintBreak(){let o=$p('#pomobrk');const show=P.set.hide&&P.run&&P.phase!=='work';
  if(!show){if(o)o.remove();document.body.classList.remove('pomo-brk');return}
  if(!o){o=document.createElement('div');o.id='pomobrk';o.className='pbrk';document.body.appendChild(o)}
  document.body.classList.add('pomo-brk');
  o.innerHTML='<div><p>'+PH[P.phase]+'</p><b>'+clock(left())+'</b><span>Стани, испиј вода, одмори ги очите.</span><button class="b" data-pomo="skip">Прескокни ја паузата</button></div>'}
function paint(){paintChip();paintBreak();const el=$p('#pomo');if(!el)return;el.hidden=!open;if(open){const f=document.activeElement,k=f&&el.contains(f)?(f.dataset.pomo||f.dataset.pi||f.dataset.pd||f.dataset.pp||f.dataset.pk):null;el.innerHTML=sheet();
  if(k){const g=[...el.querySelectorAll('button,input')].find(x=>(x.dataset.pomo||x.dataset.pi||x.dataset.pd||x.dataset.pp||x.dataset.pk)===k);if(g)g.focus()}}}
function setOpen(v){open=v;paint();if(v){loop();const g=$p('#pomo .pgo');if(g)g.focus()}else{const b=$p('#pomob');if(b)b.focus()}}
/* changing a length while the phase has not started takes effect at once; a running phase keeps its end */
function changed(){if(!active()){P.left=null}save();paint()}
document.addEventListener('click',e=>{const t=e.target.closest('#pomob,[data-pomo],[data-pi],[data-pd],[data-pp]');const el=$p('#pomo');
  if(!t){if(open&&el&&!el.contains(e.target))setOpen(false);return}
  if(t.id==='pomob')return setOpen(!open);
  const a=t.dataset.pomo,s=P.set;
  if(a==='close')return setOpen(false);if(a==='start')return start();if(a==='pause')return pause();
  if(a==='skip')return next(false);if(a==='reset')return reset();if(a==='stop')return stop();
  const k=t.dataset.pi||t.dataset.pd;if(k){const[lo,hi,st]=LIM[k];s[k]=Math.min(hi,Math.max(lo,s[k]+(t.dataset.pi?st:-st)));return changed()}
  const p=t.dataset.pp;if(p!=null&&p!=='c'){[s.work,s.brk,s.lng]=PRE[+p];return changed()}
  if(p==='c'){const r=el&&el.querySelector('.pset button');if(r)r.focus()}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.pk;if(!k)return;P.set[k]=e.target.checked;if(k==='sound'&&P.set.sound)askNotify();save();paint()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(P.run&&left()<=0)finish();paint()}});
window.addEventListener('storage',e=>{if(e.key===KEY){P=load();if(P.run)loop();paint()}});
/* for Статистика: minutes of focus today and in total */
window.POMO={data:()=>({set:P.set,days:P.days}),
  /* sync (Phase 6): settings and focus days from another device; a running timer is left alone */
  put(set,days){if(set&&typeof set==='object')P.set=Object.assign({},DEF,set);if(days&&typeof days==='object')P.days=days;save();paint()},
  statHTML(){const all=Object.values(P.days).reduce((a,d)=>a+d.min,0);if(all<1)return'';
  return'<div class="stat"><div class="big">'+Math.round(today().min)+' мин</div>фокус денес · вкупно '+(all>=60?Math.floor(all/60)+' ч '+Math.round(all%60)+' мин':Math.round(all)+' мин')+'</div>'}};
if(P.run&&left()<=0)finish();
if(P.run)loop();paint();
})();
