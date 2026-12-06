/* Checks for one subject, shared by build.mjs (subjects/ in the repo) and the app (importing a .zip, Phase 4).
   Input: { dir, subject: text of subject.json, files: [{name, text}] (questions/*.json), sheet?: text, imgs: [{name, size}], taken?: Set of ids, katex? }
   Output: { errors, warns, meta, qs, full } — meta gets the same defaults the app expects. Nothing here touches the file system or the DOM. */
(function (root) {
// a single backslash in JSON silently turns \frac, \beta, \theta, \neq, \rho into control characters
const CTRL = { '\f': '\\f (пр. \\frac)', '\b': '\\b (пр. \\beta, \\binom)', '\t': '\\t (пр. \\theta, \\text)', '\r': '\\r (пр. \\rho, \\right)' };
const MRX = /```[\s\S]*?```|`[^`\n]*`|\\\$|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
const ID_RX = /^[a-z][a-z0-9-]{0,15}$/;
const IMG_EXT = { webp: 'webp', png: 'png', jpg: 'jpeg', jpeg: 'jpeg', svg: 'svg+xml', gif: 'gif' };

function validateSubject(o) {
  const errors = [], warns = [], dir = o.dir ?? 'предмет', katex = o.katex || null;
  const err = (where, msg) => errors.push(where + ': ' + msg);
  const parse = (where, text) => {
    try { return JSON.parse(String(text).replace(/^﻿/, '')); }
    catch (e) { err(where, 'невалиден JSON – ' + e.message + '. Во JSON секоја LaTeX команда се пишува со две коси црти: \\\\frac'); return null; }
  };
  const imgSet = new Set((o.imgs || []).map(x => x.name.replace(/\.png$/, '.webp')));
  for (const x of o.imgs || []) if (x.size > 400e3) warns.push(dir + '/img/' + x.name + ': ' + Math.round(x.size / 1e3) + ' KB, смали ја под ~200 KB (webp)');
  function checkText(where, v, math) {
    if (typeof v !== 'string') return err(where, 'треба да е текст');
    for (const c in CTRL) if (v.includes(c)) err(where, 'единечна коса црта ' + CTRL[c] + ' – напиши \\\\');
    for (const m of v.matchAll(/!\[.*?\]\((.+?)\)/g)) if (!imgSet.has(m[1].replace(/\.png$/, '.webp'))) err(where, 'нема слика ' + m[1]);
    if (!math) return;
    const rest = v.replace(MRX, (m, d, i) => {
      const t = d ?? i;
      if (t === undefined) return '';
      if (/\n\s*(eq|abla|ot|eg|u|i|less|mid)\b/.test(t)) err(where, 'сомнителен нов ред во формула (единечна \\n, пр. \\neq?): ' + t.slice(0, 60));
      if (katex) try { katex.renderToString(t.trim(), { displayMode: d !== undefined, throwOnError: true, strict: false }); }
      catch (e) { err(where, 'формула не се чита: ' + t.trim().slice(0, 80) + ' – ' + e.message); }
      return '';
    });
    if (rest.includes('$')) err(where, 'незатворен $ (за обичен долар пиши \\\\$)');
  }

  const W = dir + '/subject.json', s = parse(W, o.subject);
  if (!s) return { errors, warns };
  if (s.fmt !== undefined && s.fmt !== 1) err(W, 'fmt: само 1 е поддржан');
  if (!ID_RX.test(s.id || '')) err(W, 'id: мали латинични букви/бројки, до 16 знаци');
  else if (o.taken && o.taken.has(s.id)) err(W, 'id „' + s.id + '“ веќе постои');
  if (!s.name) err(W, 'нема name');
  if (s.color !== undefined && !/^#[0-9a-f]{6}$/i.test(s.color)) err(W, 'color: пр. "#7F77DD"');
  if (!Array.isArray(s.sections) || !s.sections.length || s.sections.some(x => typeof x !== 'string' || !x.trim())) { err(W, 'нема sections (листа од имиња)'); return { errors, warns }; }
  if (s.tracks !== undefined) {
    if (!Array.isArray(s.tracks) || !s.tracks.length) err(W, 'tracks: листа од { id, name, sections }');
    else { const used = new Set(), tid = new Set();
      s.tracks.forEach((t, i) => {
        if (!t.id || !t.name || tid.has(t.id) || !Array.isArray(t.sections) || !t.sections.length || t.sections.some(k => !(k in s.sections))) return err(W, 'tracks[' + i + ']: треба единствен id, name и sections со постоечки делови');
        for (const k of ['rotate', 'long', 'tryFirst', 'code']) if (t[k] !== undefined && typeof t[k] !== 'boolean') err(W, 'tracks[' + i + '].' + k + ': true или false');
        tid.add(t.id); t.sections.forEach(k => { if (used.has(k)) err(W, 'tracks: делот ' + k + ' е во две групи'); used.add(k) });
      });
      s.sections.forEach((_, k) => { if (!used.has(k)) warns.push(W + ': делот ' + k + ' не е во ниту една група (tracks)') }) }
  }
  if (s.kol !== undefined && (!Array.isArray(s.kol) || s.kol.length !== 2 || s.kol.some(a => !Array.isArray(a) || !a.length || a.some(k => !Number.isInteger(k) || !(k in s.sections)))))
    err(W, 'kol: две листи со броеви на делови, пр. [[0,1,2],[3,4]]');
  if (s.mix !== undefined && !(Number.isInteger(s.mix) && s.mix >= 1)) err(W, 'mix: цел број ≥ 1');
  if (s.sectionWeights !== undefined && (!Array.isArray(s.sectionWeights) || s.sectionWeights.length !== s.sections.length || s.sectionWeights.some(x => !(x >= 0)))) err(W, 'sectionWeights: по еден број ≥ 0 за секој дел');
  s.math = !!s.math;
  s.exam = { n: 'испит', d: 'испитот', ...s.exam };
  s.items = s.math
    ? { one: 'задача', many: 'задачи', def: 'задачите', sdef: 'задачата', each: 'секоја задача', ...s.items }
    : { one: 'прашање', many: 'прашања', def: 'прашањата', sdef: 'прашањето', each: 'секое прашање', ...s.items };
  s.test = { n: 5, min: 90, paper: s.math, ...s.test };
  if (!(s.test.n >= 1 && s.test.min >= 5)) err(W, 'test.n / test.min');
  const math = s.math || !!s.tex;

  const qs = [], full = {}, seen = new Map();
  for (const f of (o.files || []).slice().sort((a, b) => a.name < b.name ? -1 : 1)) {
    const arr = parse(dir + '/' + f.name, f.text);
    if (!arr) continue;
    if (!Array.isArray(arr)) { err(dir + '/' + f.name, 'треба да е листа [ … ]'); continue; }
    arr.forEach((q, i) => {
      const w = dir + '/' + f.name + ' #' + (q && q.n !== undefined ? q.n : 'ставка ' + (i + 1));
      if (!q || typeof q !== 'object') return err(w, 'треба да е објект { n, s, q, a, k }');
      if (!Number.isInteger(q.n) || q.n < 1) return err(w, 'n треба да е позитивен цел број');
      if (seen.has(q.n)) return err(w, 'n се повторува (веќе во ' + seen.get(q.n) + ')');
      seen.set(q.n, f.name);
      if (!Number.isInteger(q.s) || q.s < 0 || q.s >= s.sections.length) return err(w, 's (дел) треба да е 0–' + (s.sections.length - 1));
      const T = (k, v) => checkText(w + ' ' + k, v, math);
      T('q', q.q); T('a', q.a);
      if (q.t !== undefined) T('t', q.t);
      else if (!q.intro && typeof q.q === 'string' && /!\[/.test(q.q)) warns.push(w + ': сликата во q се гледа само ако има и краток наслов t');
      if (q.full !== undefined) T('full', q.full);
      if (!Array.isArray(q.k) || !q.k.length) err(w, 'k треба да е листа со барем еден чекор'); else q.k.forEach((k, j) => T('k[' + j + ']', k));
      if (q.h !== undefined) { if (!q.h || typeof q.h !== 'object' || Array.isArray(q.h)) err(w, 'h треба да е { type, ref, f }'); else for (const k of Object.keys(q.h)) { if (!['type', 'ref', 'f'].includes(k)) err(w, 'непознато поле h.' + k); else if (q.h[k]) T('h.' + k, q.h[k]); } }
      for (const k of ['examOnly', 'intro', 'steps']) if (q[k] !== undefined && typeof q[k] !== 'boolean') err(w, k + ' треба да е true/false');
      if (q.pr !== undefined && q.pr !== 'A' && q.pr !== 'B') err(w, 'pr треба да е "A" или "B"');
      if (q.src !== undefined) T('src', q.src);
      if (q.ref !== undefined) T('ref', q.ref);
      if (q.type !== undefined && typeof q.type !== 'string') err(w, 'type треба да е текст');
      if (q.ord !== undefined && typeof q.ord !== 'number') err(w, 'ord треба да е број (редослед на учење)');
      if (q.g !== undefined && !(typeof q.g === 'string' || (Array.isArray(q.g) && q.g.every(x => typeof x === 'string')))) err(w, 'g (тема) треба да е текст или листа од текстови');
      if (q.sim !== undefined && !(Array.isArray(q.sim) && q.sim.every(Number.isInteger))) err(w, 'sim треба да е листа од броеви n');
      const { full: fl, ...rest } = q;
      if (fl) full[q.n] = fl;
      qs.push(rest);
    });
  }
  if (!qs.length) warns.push(dir + ': нема прашања');
  for (const q of qs) for (const n of q.sim || []) if (!seen.has(n) || n === q.n) err(dir + ' #' + q.n, 'sim: нема друга задача со n = ' + n);
  const useG = new Set(qs.filter(q => !q.intro).flatMap(q => [].concat(q.g || [])));
  for (const q of qs.filter(q => q.intro && q.g)) { if (typeof q.g !== 'string') err(dir + ' #' + q.n, 'g кај вовед е еден текст'); else if (!useG.has(q.g)) warns.push(dir + ' #' + q.n + ': воведот „' + q.g + '“ не е закачен на ниту една картичка'); }
  // optional cheat sheet: sheet.json = { name, intro?, search?, tabs: [{ id, name, md }] }
  if (o.sheet !== undefined) { const w = dir + '/sheet.json', sh = parse(w, o.sheet);
    if (sh) { if (!Array.isArray(sh.tabs) || !sh.tabs.length) err(w, 'треба tabs: [{ id, name, md }]');
      else { const ti = new Set(); sh.tabs.forEach((t, i) => { if (!t.id || !t.name || ti.has(t.id)) err(w, 'tabs[' + i + ']: треба единствен id и name'); ti.add(t.id); checkText(w + ' ' + t.id, t.md, math) }); if (sh.intro) checkText(w + ' intro', sh.intro, math); s.sheet = { name: sh.name || 'Подсетник', intro: sh.intro || '', search: sh.search || '', tabs: sh.tabs }; } } }
  // ord (optional) = recommended learning order; n stays the id, so progress is kept
  qs.sort((a, b) => (a.ord ?? a.n) - (b.ord ?? b.n) || a.n - b.n);
  const bp = new Set();
  for (const b of s.blueprints || []) {
    const w = W + ' blueprint ' + (b.id || '?');
    if (!b.id || !b.name || !(b.min >= 5)) err(w, 'треба id, name и min');
    if (bp.has(b.id)) err(w, 'id се повторува'); bp.add(b.id);
    if (!Array.isArray(b.slots) || !b.slots.length) { err(w, 'нема slots'); continue; }
    b.slots.forEach((x, i) => {
      if (!x.name || !Array.isArray(x.sections) || !x.sections.length || x.sections.some(k => !(k in s.sections))) return err(w, 'slot ' + (i + 1) + ': треба name и sections со постоечки делови');
      const have = qs.filter(q => !q.examOnly && !q.intro && x.sections.includes(q.s)).length;
      if (have < (x.n || 1)) warns.push(w + ': „' + x.name + '“ има само ' + have + ' од ' + (x.n || 1) + ' потребни');
    });
  }
  for (const x of s.exams || []) {
    const w = W + ' exam ' + (x.id || '?');
    if (!x.id || !x.name || !(x.min >= 5) || !Array.isArray(x.list) || !x.list.length) { err(w, 'треба id, name, min и list'); continue; }
    for (const n of x.list) if (!seen.has(n)) err(w, 'нема задача со n = ' + n);
  }
  return { errors, warns, meta: s, qs, full };
}
const api = { validateSubject, ID_RX, IMG_EXT };
if (typeof module === 'object' && module.exports) module.exports = api; else root.VALIDATE = api;
})(typeof self !== 'undefined' ? self : this);
