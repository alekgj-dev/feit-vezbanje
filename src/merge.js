/* Phase 6: merging two sync documents. Shared by the app (inlined by build.mjs) and the Worker (worker/src/index.js).
   merge(a, b) is commutative, so the Worker and every device end up with the same result whatever the order.
   Document:
     { v: 1,
       it: { key: { v, t } },          single values, the later t wins (settings, chosen subjects, colors, edits, own subjects)
       sj: { id: { cards, intros, log, tests, tdone, day, newDone, u, rs } },   progress per subject, merged per card
       pd: { 'YYYY-MM-DD': { min, rounds } },   pomodoro focus per day
       dv: { devId: { name, t } } }    devices that synced, last time
   Cards: the one with the later last review (t) wins, so studying offline on two devices keeps both.
   rs = time of „Избриши го целиот напредок“: older cards, tests and logs are dropped on every device. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.MERGE = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const J = x => JSON.stringify(x === undefined ? null : x);
  const pick = (x, y) => (J(x) >= J(y) ? x : y); // deterministic tie-break
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const arr = x => (Array.isArray(x) ? x : []);
  const num = x => (typeof x === 'number' && isFinite(x) ? x : 0);
  const keys = (...os) => [...new Set(os.flatMap(o => Object.keys(obj(o))))].sort(); // sorted, so the result doesn't depend on the order

  function item(x, y) {
    if (!x) return y; if (!y) return x;
    const tx = num(x.t), ty = num(y.t);
    return tx > ty ? x : ty > tx ? y : pick(x, y);
  }
  function card(x, y) {
    if (!x) return y; if (!y) return x;
    const tx = num(x.t), ty = num(y.t);
    if (tx !== ty) return tx > ty ? x : y;
    const rx = num(x.r), ry = num(y.r);
    return rx !== ry ? (rx > ry ? x : y) : pick(x, y);
  }
  function logDay(x, y) {
    const o = {}, a = obj(x), b = obj(y);
    for (const k of keys(a, b)) o[k] = Math.max(num(a[k]), num(b[k]));
    return o;
  }
  function uniq(list) { const seen = new Set(), out = []; for (const x of list) { const k = J(x); if (!seen.has(k)) { seen.add(k); out.push(x); } } return out; }

  function subj(a, b) {
    a = obj(a); b = obj(b);
    const rs = Math.max(num(a.rs), num(b.rs));
    const live = s => num(s.rs) >= rs; // a side that was not reset after the other side's reset
    const sides = [a, b].filter(live);
    const cards = {}, intros = {}, log = {}, ok = (s, c) => live(s) || num(c && c.t) > rs;
    for (const n of keys(a.cards, b.cards)) { const x = obj(a.cards)[n], y = obj(b.cards)[n], c = card(x && ok(a, x) ? x : null, y && ok(b, y) ? y : null); if (c) cards[n] = c; }
    for (const n of keys(...sides.map(s => s.intros))) intros[n] = 1;
    for (const d of keys(...sides.map(s => s.log))) log[d] = sides.reduce((v, s) => obj(s.log)[d] ? logDay(v, obj(s.log)[d]) : v, undefined);
    const tests = uniq(sides.flatMap(s => arr(s.tests))).sort((x, y) => (String(x && x.date) < String(y && y.date) ? -1 : String(x && x.date) > String(y && y.date) ? 1 : J(x) < J(y) ? -1 : 1));
    const tdone = uniq(sides.flatMap(s => arr(s.tdone))).sort();
    let day = '', newDone = 0;
    for (const s of sides) { const d = String(s.day || ''); if (d > day) { day = d; newDone = num(s.newDone); } else if (d === day) newDone = Math.max(newDone, num(s.newDone)); }
    const o = { cards, intros, log, tests, tdone, day, newDone, u: Math.max(num(a.u), num(b.u)) };
    if (rs) o.rs = rs;
    return o;
  }

  function merge(a, b) {
    a = obj(a); b = obj(b);
    const o = { v: 1, it: {}, sj: {}, pd: {}, dv: {} };
    for (const k of keys(a.it, b.it)) o.it[k] = item(obj(a.it)[k], obj(b.it)[k]);
    for (const k of keys(a.sj, b.sj)) o.sj[k] = subj(obj(a.sj)[k], obj(b.sj)[k]);
    for (const k of keys(a.pd, b.pd).slice(-120)) { const x = obj(obj(a.pd)[k]), y = obj(obj(b.pd)[k]); o.pd[k] = { min: Math.max(num(x.min), num(y.min)), rounds: Math.max(num(x.rounds), num(y.rounds)) }; }
    for (const k of keys(a.dv, b.dv)) { const x = obj(a.dv)[k], y = obj(b.dv)[k]; o.dv[k] = !x ? y : !y ? x : num(x.t) !== num(y.t) ? (num(x.t) > num(y.t) ? x : y) : pick(x, y); }
    return o;
  }
  // The Worker stores a document as parts (one row each) and only sends parts whose hash the device doesn't have.
  // Parts: 'it:<key>', 'sj:<id>', 'pd', 'dv'.
  function split(d) {
    d = obj(d); const o = {};
    for (const [k, v] of Object.entries(obj(d.it))) o['it:' + k] = v;
    for (const [k, v] of Object.entries(obj(d.sj))) o['sj:' + k] = v;
    if (d.pd && Object.keys(d.pd).length) o.pd = d.pd;
    if (d.dv && Object.keys(d.dv).length) o.dv = d.dv;
    return o;
  }
  function join(parts) {
    const d = { v: 1, it: {}, sj: {}, pd: {}, dv: {} };
    for (const [p, v] of Object.entries(obj(parts))) {
      if (p.startsWith('it:')) d.it[p.slice(3)] = v; else if (p.startsWith('sj:')) d.sj[p.slice(3)] = v; else if (p === 'pd') d.pd = obj(v); else if (p === 'dv') d.dv = obj(v);
    }
    return d;
  }
  // cyrb53: a fast 53-bit string hash, enough to tell whether a part changed
  function hash(s) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  return { merge, subj, J, split, join, hash };
});
