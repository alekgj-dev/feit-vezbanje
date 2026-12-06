// node build.mjs [subjects-folder] [output.html]
// Checks every subject and bundles engine + data into one offline HTML file.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SUBJ = path.resolve(process.argv[2] || path.join(ROOT, 'subjects'));
const OUT = path.resolve(process.argv[3] || path.join(ROOT, 'Vezbanje.html'));
const katex = createRequire(import.meta.url)('./vendor/katex/katex.min.js');
const errors = [], warns = [];
const err = (where, msg) => errors.push(where + ': ' + msg);
const read = f => fs.readFileSync(f, 'utf8').replace(/^﻿/, '');

// a single backslash in JSON silently turns \frac, \beta, \theta, \neq, \rho into control characters
const CTRL = { '\f': '\\f (пр. \\frac)', '\b': '\\b (пр. \\beta, \\binom)', '\t': '\\t (пр. \\theta, \\text)', '\r': '\\r (пр. \\rho, \\right)' };
function parse(file) {
  try { return JSON.parse(read(file)); }
  catch (e) { err(path.relative(SUBJ, file), 'невалиден JSON – ' + e.message + '. Во JSON секоја LaTeX команда се пишува со две коси црти: \\\\frac'); return null; }
}
const MRX = /```[\s\S]*?```|`[^`\n]*`|\\\$|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
function checkText(where, v, math, imgs) {
  if (typeof v !== 'string') return err(where, 'треба да е текст');
  for (const c in CTRL) if (v.includes(c)) err(where, 'единечна коса црта ' + CTRL[c] + ' – напиши \\\\');
  for (const m of v.matchAll(/!\[.*?\]\((.+?)\)/g)) if (!imgs.has(m[1].replace(/\.png$/, '.webp'))) err(where, 'нема слика ' + m[1]);
  if (!math) return;
  const rest = v.replace(MRX, (m, d, i) => {
    const t = d ?? i;
    if (t === undefined) return '';
    if (/\n\s*(eq|abla|ot|eg|u|i|less|mid)\b/.test(t)) err(where, 'сомнителен нов ред во формула (единечна \\n, пр. \\neq?): ' + t.slice(0, 60));
    try { katex.renderToString(t.trim(), { displayMode: d !== undefined, throwOnError: true, strict: false }); }
    catch (e) { err(where, 'формула не се чита: ' + t.trim().slice(0, 80) + ' – ' + e.message); }
    return '';
  });
  if (rest.includes('$')) err(where, 'незатворен $ (за обичен долар пиши \\\\$)');
}

const subjects = [], ids = new Set();
for (const dir of fs.readdirSync(SUBJ).sort()) {
  const base = path.join(SUBJ, dir);
  if (dir.startsWith('_') || !fs.statSync(base).isDirectory()) continue;
  const sf = path.join(base, 'subject.json');
  if (!fs.existsSync(sf)) { warns.push(dir + ': нема subject.json, прескокнато'); continue; }
  const s = parse(sf);
  if (!s) continue;
  const W = dir + '/subject.json';
  if (!/^[a-z][a-z0-9-]{0,15}$/.test(s.id || '')) err(W, 'id: мали латинични букви/бројки');
  if (ids.has(s.id)) err(W, 'id „' + s.id + '“ веќе постои'); ids.add(s.id);
  if (!s.name) err(W, 'нема name');
  if (s.color !== undefined && !/^#[0-9a-f]{6}$/i.test(s.color)) err(W, 'color: пр. "#7F77DD"');
  if (!Array.isArray(s.sections) || !s.sections.length) { err(W, 'нема sections'); continue; }
  if (s.tracks !== undefined) {
    if (!Array.isArray(s.tracks) || !s.tracks.length) err(W, 'tracks: листа од { id, name, sections }');
    else { const used = new Set(), tid = new Set();
      s.tracks.forEach((t, i) => {
        if (!t.id || !t.name || tid.has(t.id) || !Array.isArray(t.sections) || !t.sections.length || t.sections.some(k => !(k in s.sections))) return err(W, 'tracks[' + i + ']: треба единствен id, name и sections со постоечки делови');
        if (t.rotate !== undefined && typeof t.rotate !== 'boolean') err(W, 'tracks[' + i + '].rotate: true или false');
        if (t.long !== undefined && typeof t.long !== 'boolean') err(W, 'tracks[' + i + '].long: true или false');
        for (const k of ['tryFirst', 'code']) if (t[k] !== undefined && typeof t[k] !== 'boolean') err(W, 'tracks[' + i + '].' + k + ': true или false');
        tid.add(t.id); t.sections.forEach(k => { if (used.has(k)) err(W, 'tracks: делот ' + k + ' е во две групи'); used.add(k) });
      });
      s.sections.forEach((_, k) => { if (!used.has(k)) warns.push(W + ': делот ' + k + ' не е во ниту една група (tracks)') }) }
  }
  if (s.mix !== undefined && !(Number.isInteger(s.mix) && s.mix >= 1)) err(W, 'mix: цел број ≥ 1');
  if (s.sectionWeights !== undefined && (!Array.isArray(s.sectionWeights) || s.sectionWeights.length !== s.sections.length || s.sectionWeights.some(x => !(x >= 0)))) err(W, 'sectionWeights: по еден број ≥ 0 за секој дел');
  s.math = !!s.math;
  s.exam = { n: 'испит', d: 'испитот', ...s.exam };
  s.items = s.math
    ? { one: 'задача', many: 'задачи', def: 'задачите', sdef: 'задачата', each: 'секоја задача', ...s.items }
    : { one: 'прашање', many: 'прашања', def: 'прашањата', sdef: 'прашањето', each: 'секое прашање', ...s.items };
  s.test = { n: 5, min: 90, paper: s.math, ...s.test };
  if (!(s.test.n >= 1 && s.test.min >= 5)) err(W, 'test.n / test.min');

  const idir = path.join(base, 'img'), imgs = {};
  if (fs.existsSync(idir)) for (const f of fs.readdirSync(idir)) {
    const ext = path.extname(f).slice(1).toLowerCase(), mime = { webp: 'webp', png: 'png', jpg: 'jpeg', jpeg: 'jpeg', svg: 'svg+xml', gif: 'gif' }[ext];
    if (mime) imgs[f.replace(/\.png$/, '.webp')] = 'data:image/' + mime + ';base64,' + fs.readFileSync(path.join(idir, f)).toString('base64');
  }
  const imgSet = new Set(Object.keys(imgs)), qs = [], full = {}, seen = new Map();
  const qdir = path.join(base, 'questions');
  for (const f of fs.existsSync(qdir) ? fs.readdirSync(qdir).filter(x => x.endsWith('.json')).sort() : []) {
    const arr = parse(path.join(qdir, f));
    if (!arr) continue;
    if (!Array.isArray(arr)) { err(dir + '/' + f, 'треба да е листа [ … ]'); continue; }
    arr.forEach((q, i) => {
      const w = dir + '/' + f + ' #' + (q.n ?? 'ставка ' + (i + 1));
      if (!Number.isInteger(q.n) || q.n < 1) return err(w, 'n треба да е позитивен цел број');
      if (seen.has(q.n)) return err(w, 'n се повторува (веќе во ' + seen.get(q.n) + ')');
      seen.set(q.n, f);
      if (!Number.isInteger(q.s) || q.s < 0 || q.s >= s.sections.length) return err(w, 's (дел) треба да е 0–' + (s.sections.length - 1));
      const T = (k, v) => checkText(w + ' ' + k, v, s.math || !!s.tex, imgSet);
      T('q', q.q); T('a', q.a);
      if (q.t !== undefined) T('t', q.t);
      if (q.full !== undefined) T('full', q.full);
      if (!Array.isArray(q.k) || !q.k.length) err(w, 'k треба да е листа со барем еден чекор'); else q.k.forEach((k, j) => T('k[' + j + ']', k));
      if (q.h !== undefined) { if (!q.h || typeof q.h !== 'object' || Array.isArray(q.h)) err(w, 'h треба да е { type, ref, f }'); else for (const k of Object.keys(q.h)) { if (!['type', 'ref', 'f'].includes(k)) err(w, 'непознато поле h.' + k); else if (q.h[k]) T('h.' + k, q.h[k]); } }
      if (q.examOnly !== undefined && typeof q.examOnly !== 'boolean') err(w, 'examOnly треба да е true/false');
      if (q.intro !== undefined && typeof q.intro !== 'boolean') err(w, 'intro треба да е true/false');
      if (q.pr !== undefined && q.pr !== 'A' && q.pr !== 'B') err(w, 'pr треба да е "A" или "B"');
      if (q.src !== undefined) T('src', q.src);
      if (q.steps !== undefined && typeof q.steps !== 'boolean') err(w, 'steps треба да е true/false');
      if (q.ord !== undefined && typeof q.ord !== 'number') err(w, 'ord треба да е број (редослед на учење)');
      if (q.g !== undefined && !(typeof q.g === 'string' || (Array.isArray(q.g) && q.g.every(x => typeof x === 'string')))) err(w, 'g (тема) треба да е текст или листа од текстови');
      if (q.sim !== undefined && !(Array.isArray(q.sim) && q.sim.every(Number.isInteger))) err(w, 'sim треба да е листа од броеви n');
      const { full: fl, ...rest } = q;
      if (fl) full[q.n] = fl;
      qs.push(rest);
    });
  }
  if (!qs.length) { warns.push(dir + ': нема прашања, прескокнато'); continue; }
  for (const q of qs) for (const n of q.sim || []) if (!seen.has(n) || n === q.n) err(dir + ' #' + q.n, 'sim: нема друга задача со n = ' + n);
  const intG = new Set(qs.filter(q => q.intro && q.g).map(q => q.g)), useG = new Set(qs.filter(q => !q.intro).flatMap(q => [].concat(q.g || []))), introsG = qs.filter(q => q.intro && q.g);
  for (const q of introsG) { if (typeof q.g !== 'string') err(dir + ' #' + q.n, 'g кај вовед е еден текст'); else if (!useG.has(q.g)) warns.push(dir + ' #' + q.n + ': воведот „' + q.g + '“ не е закачен на ниту една картичка'); }
  // optional cheat sheet: sheet.json = { name, intro?, tabs: [{ id, name, md }] }
  const shf = path.join(base, 'sheet.json');
  if (fs.existsSync(shf)) { const sh = parse(shf); const w = dir + '/sheet.json';
    if (sh) { if (!Array.isArray(sh.tabs) || !sh.tabs.length) err(w, 'треба tabs: [{ id, name, md }]');
      else { const ti = new Set(); sh.tabs.forEach((t, i) => { if (!t.id || !t.name || ti.has(t.id)) err(w, 'tabs[' + i + ']: треба единствен id и name'); ti.add(t.id); checkText(w + ' ' + t.id, t.md, s.math || !!s.tex, imgSet) }); if (sh.intro) checkText(w + ' intro', sh.intro, s.math || !!s.tex, imgSet); s.sheet = { name: sh.name || 'Подсетник', intro: sh.intro || '', search: sh.search || '', tabs: sh.tabs }; } } }
  // ord (optional) = recommended learning order inside a track; n stays the id, so progress is kept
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
  subjects.push({ meta: s, qs, full, imgs, order: s.order ?? 100 });
}
if (warns.length) console.log('Предупредувања:\n  ' + warns.join('\n  '));
if (!errors.length && !subjects.length) err(SUBJ, 'нема ниту еден предмет со прашања');
if (errors.length) { console.error('\nГрешки (' + errors.length + '), ништо не е запишано:\n  ' + errors.join('\n  ')); process.exit(1); }
subjects.sort((a, b) => a.order - b.order);
// dot colors: never red/orange/yellow/green, those are the ring levels
const PAL = ['#7F77DD', '#378ADD', '#D4537E', '#17A2B8', '#A65BC8', '#8A7F76'].filter(c => !subjects.some(x => (x.meta.color || '').toLowerCase() === c.toLowerCase()));
subjects.forEach(x => { x.meta.color ||= PAL.shift() || '#888780'; });

const json = (id, v) => '<script type="application/json" id="' + id + '">' + JSON.stringify(v).replace(/</g, '\\u003c') + '</script>\n';
const V = path.join(ROOT, 'vendor/katex'), anyMath = subjects.some(x => x.meta.math || x.meta.tex);
let kcss = '', kjs = '';
if (anyMath) {
  kcss = read(path.join(V, 'katex.min.css')).replace(/src:url\(fonts\/([\w-]+\.woff2)\) format\("woff2"\)[^;}]*/g, (_, f) => 'src:url(data:font/woff2;base64,' + fs.readFileSync(path.join(V, 'fonts', f)).toString('base64') + ') format("woff2")');
  if (kcss.includes('url(fonts/')) { console.error('KaTeX фонтовите не се вградени'); process.exit(1); }
  kjs = '<script>' + read(path.join(V, 'katex.min.js')) + '</script>\n';
}
const src = f => read(path.join(ROOT, 'src', f));
const ICON = fs.readFileSync(path.join(ROOT, 'src', 'icon.png')).toString('base64');
const html = '<!DOCTYPE html>\n<html lang="mk">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Вежбање</title>\n' +
  '<link rel="icon" type="image/png" href="data:image/png;base64,' + ICON + '">\n<link rel="apple-touch-icon" href="data:image/png;base64,' + ICON + '">\n' +
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">\n' +
  '<style>\n' + kcss + '\n' + src('style.css') + '</style>\n</head>\n<body>\n' + src('body.html') +
  json('app-subjects', subjects.map(x => x.meta)) + subjects.map(x => json('q-' + x.meta.id, x.qs) + json('f-' + x.meta.id, x.full) + json('i-' + x.meta.id, x.imgs)).join('') +
  kjs + '<script>\n' + src('app.js').replace(/^\{\r?\n/, () => '{\n' + src('stage.js') + '\n' + src('edit.js') + '\n') + '</script>\n<script>\n' + src('pomodoro.js') + '</script>\n<script>\n' + src('select.js') + '</script>\n</body>\n</html>\n';
fs.writeFileSync(OUT, html);
console.log(subjects.map(x => x.meta.name + ': ' + x.qs.length).join('\n') + '\n→ ' + path.basename(OUT) + ' (' + (html.length / 1e6).toFixed(1) + ' MB)');
