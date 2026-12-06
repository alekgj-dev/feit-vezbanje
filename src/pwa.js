/* Phone app (Phase 5): manifest + service worker on the online version only.
   The downloaded single file (file://) already works offline and can't use either. */
(function () {
  const web = /^https?:$/.test(location.protocol);
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let ask = null, ready = false;
  if (web) {
    const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
    if ('serviceWorker' in navigator) addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { ready = true; paint() }).catch(() => {});
    });
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; paint() });
  addEventListener('appinstalled', () => { ask = null; paint() });
  const ONLINE = 'https://alekgj-dev.github.io/feit-vezbanje/Vezbanje.html';
  function state() {
    if (!web) return { t: 'Ова е симнатиот фајл: веќе работи без интернет. За икона на телефонот отвори ја <a href="' + ONLINE + '" target="_blank" rel="noopener">онлајн верзијата</a> (напредокот е посебен, пренеси го со резервна копија).' };
    if (standalone()) return { t: 'Инсталирана. Работи и без интернет.' };
    if (ask) return { t: 'Икона на почетниот екран, цел екран и работа без интернет.', b: '<button class="b sm" data-pwa>Инсталирај</button>' };
    if (ios) return { t: 'Во Safari: копчето Сподели, па „Додај на почетен екран“. Работи и без интернет.' };
    return { t: ready ? 'Работи и без интернет. На телефон: менито на прелистувачот → „Инсталирај апликација“ или „Додај на почетен екран“.' : 'На телефон: менито на прелистувачот → „Инсталирај апликација“ или „Додај на почетен екран“.' };
  }
  function paint() {
    const n = document.getElementById('pwan'), b = document.getElementById('pwab');
    if (!n || !b) return;
    const s = state(); n.innerHTML = s.t; b.innerHTML = s.b || '';
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-pwa]') || !ask) return;
    const p = ask; ask = null;
    p.prompt(); (p.userChoice || Promise.resolve()).finally(paint);
  });
  window.PWA = { paint, row: () => state() };
  paint();
})();
