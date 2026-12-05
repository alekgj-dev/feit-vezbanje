/* Every native <select> gets an app-styled button + list. The real <select> stays (hidden) and keeps its value,
   so app code that reads .value or listens for 'change' works unchanged. New selects are picked up automatically. */
(()=>{
const CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
let menu=null;
const label=s=>{const o=s.options[s.selectedIndex];return o?o.textContent:''};
function enhance(s){if(s.dataset.csel)return;s.dataset.csel='1';s.classList.add('csel-native');s.tabIndex=-1;s.setAttribute('aria-hidden','true');
  const b=document.createElement('button');b.type='button';b.className='csel';b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
  const l=s.getAttribute('aria-label');if(l)b.setAttribute('aria-label',l);
  b.innerHTML='<span></span>'+CHEV;b.firstChild.textContent=label(s);b.disabled=s.disabled;s.after(b);s._csel=b;
  s.addEventListener('change',()=>{b.firstChild.textContent=label(s)})}
function close(focus){if(!menu)return;const{b}=menu;menu.el.remove();b.setAttribute('aria-expanded','false');menu=null;if(focus)b.focus()}
function open(b){const s=b.previousElementSibling;if(!s||s.tagName!=='SELECT')return;close();
  const el=document.createElement('div');el.className='cselm';el.setAttribute('role','listbox');
  [...s.options].forEach((o,i)=>{const x=document.createElement('button');x.type='button';x.setAttribute('role','option');x.dataset.i=i;x.textContent=o.textContent;x.disabled=o.disabled;
    x.setAttribute('aria-selected',String(i===s.selectedIndex));el.appendChild(x)});
  (b.closest('dialog')||document.body).appendChild(el);
  const r=b.getBoundingClientRect(),h=Math.min(320,el.scrollHeight),below=innerHeight-r.bottom-12>=h||r.top<h;
  el.style.left=Math.max(8,Math.min(r.left,innerWidth-Math.max(r.width,220)-8))+'px';el.style.minWidth=r.width+'px';
  el.style.top=(below?r.bottom+6:r.top-h-6)+'px';el.style.maxHeight=h+'px';
  b.setAttribute('aria-expanded','true');menu={el,b,s};
  const cur=el.querySelector('[aria-selected=true]')||el.firstChild;if(cur){cur.focus();cur.scrollIntoView({block:'nearest'})}}
function pick(i){const{s,b}=menu;close(true);if(s.selectedIndex===i)return;s.selectedIndex=i;b.firstChild.textContent=label(s);
  s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}
document.addEventListener('click',e=>{const b=e.target.closest('.csel');if(b){e.stopPropagation();return menu&&menu.b===b?close(true):open(b)}
  const o=e.target.closest('.cselm button');if(o&&menu){e.stopPropagation();return pick(+o.dataset.i)}
  if(menu&&!e.target.closest('.cselm'))close()},true);
document.addEventListener('keydown',e=>{if(!menu)return;const xs=[...menu.el.querySelectorAll('button:not([disabled])')],k=xs.indexOf(document.activeElement);
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return close(true)}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=xs[Math.max(0,Math.min(xs.length-1,k+(e.key==='ArrowDown'?1:-1)))];if(n)n.focus()}
  if(e.key==='Home'||e.key==='End'){e.preventDefault();(e.key==='Home'?xs[0]:xs[xs.length-1]).focus()}
  if(e.key==='Tab')close()},true);
addEventListener('resize',()=>close());document.addEventListener('scroll',e=>{if(menu&&!menu.el.contains(e.target))close()},true);
const scan=root=>root.querySelectorAll&&root.querySelectorAll('select').forEach(enhance);
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.tagName==='SELECT')enhance(n);else scan(n)}));
  document.querySelectorAll('select[data-csel]').forEach(s=>{if(s._csel&&s._csel.firstChild.textContent!==label(s))s._csel.firstChild.textContent=label(s)})}).observe(document.body,{childList:true,subtree:true});
scan(document);
})();
