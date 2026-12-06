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
const V8 = createRequire(import.meta.url)('./src/validate.js');
const errors = [], warns = [];
const err = (where, msg) => errors.push(where + ': ' + msg);
const read = f => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');

// every check lives in src/validate.js, so the app runs the same ones when a .zip is imported
const subjects = [], ids = new Set();
for (const dir of fs.readdirSync(SUBJ).sort()) {
  const base = path.join(SUBJ, dir);
  if (dir.startsWith('_') || !fs.statSync(base).isDirectory()) continue;
  const sf = path.join(base, 'subject.json');
  if (!fs.existsSync(sf)) { warns.push(dir + ': нема subject.json, прескокнато'); continue; }
  const idir = path.join(base, 'img'), imgs = {}, imgList = [];
  if (fs.existsSync(idir)) for (const f of fs.readdirSync(idir)) {
    const mime = V8.IMG_EXT[path.extname(f).slice(1).toLowerCase()];
    if (!mime) continue;
    const buf = fs.readFileSync(path.join(idir, f));
    imgs[f.replace(/\.png$/, '.webp')] = 'data:image/' + mime + ';base64,' + buf.toString('base64');
    imgList.push({ name: f, size: buf.length });
  }
  const qdir = path.join(base, 'questions'), shf = path.join(base, 'sheet.json');
  const files = fs.existsSync(qdir) ? fs.readdirSync(qdir).filter(x => x.endsWith('.json')).map(f => ({ name: f, text: read(path.join(qdir, f)) })) : [];
  const r = V8.validateSubject({ dir, subject: read(sf), files, sheet: fs.existsSync(shf) ? read(shf) : undefined, imgs: imgList, taken: ids, katex });
  errors.push(...r.errors); warns.push(...r.warns.filter(w => w !== dir + ': нема прашања'));
  if (!r.meta) continue;
  ids.add(r.meta.id);
  if (!r.qs.length) { warns.push(dir + ': нема прашања, прескокнато'); continue; }
  subjects.push({ meta: r.meta, qs: r.qs, full: r.full, imgs, order: r.meta.order ?? 100 });
}
if (warns.length) console.log('Предупредувања:\n  ' + warns.join('\n  '));
if (!errors.length && !subjects.length) err(SUBJ, 'нема ниту еден предмет со прашања');
if (errors.length) { console.error('\nГрешки (' + errors.length + '), ништо не е запишано:\n  ' + errors.join('\n  ')); process.exit(1); }
subjects.sort((a, b) => a.order - b.order);
// dot colors: never red/orange/yellow/green, those are the ring levels
const PAL = ['#7F77DD', '#378ADD', '#D4537E', '#17A2B8', '#A65BC8', '#8A7F76'].filter(c => !subjects.some(x => (x.meta.color || '').toLowerCase() === c.toLowerCase()));
subjects.forEach(x => { x.meta.color ||= PAL.shift() || '#888780'; });

const json = (id, v) => '<script type="application/json" id="' + id + '">' + JSON.stringify(v).replace(/</g, '\\u003c') + '</script>\n';
const V = path.join(ROOT, 'vendor/katex'), anyMath = true; // always: a subject added in the app (Phase 4) may have formulas
let kcss = '', kjs = '';
if (anyMath) {
  kcss = read(path.join(V, 'katex.min.css')).replace(/src:url\(fonts\/([\w-]+\.woff2)\) format\("woff2"\)[^;}]*/g, (_, f) => 'src:url(data:font/woff2;base64,' + fs.readFileSync(path.join(V, 'fonts', f)).toString('base64') + ') format("woff2")');
  if (kcss.includes('url(fonts/')) { console.error('KaTeX фонтовите не се вградени'); process.exit(1); }
  kjs = '<script>' + read(path.join(V, 'katex.min.js')) + '</script>\n';
}
const src = f => read(path.join(ROOT, 'src', f));
const PROMPT = read(path.join(ROOT, 'PROMPT.md')), block = h => { const i = PROMPT.indexOf(h); const m = i < 0 ? null : PROMPT.slice(i).match(/```text\r?\n([\s\S]*?)```/); if (!m) { console.error('PROMPT.md: нема блок „' + h + '“'); process.exit(1); } return m[1].trim(); };
const appPrompt = { stage: block('## Чекор 1'), export: block('## Извоз за апликацијата') };
// Phase 6: the Worker's address (worker/README.md). Empty = no sync, „Испрати на GitHub“ falls back to download + issue.
const wf = path.join(ROOT, 'worker', 'url.txt'), WORKER = (process.env.VEZBANJE_WORKER ?? (fs.existsSync(wf) ? read(wf) : '')).trim();
const words = JSON.parse(read(path.join(ROOT, 'src', 'sync-words.json')));
if (words.length !== 256 || new Set(words).size !== 256) { console.error('src/sync-words.json: треба 256 различни зборови'); process.exit(1); }
const ICON = fs.readFileSync(path.join(ROOT, 'src', 'icon.png')).toString('base64');
const html = '<!DOCTYPE html>\n<html lang="mk">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Вежбање</title>\n' +
  '<link rel="icon" type="image/png" href="data:image/png;base64,' + ICON + '">\n<link rel="apple-touch-icon" href="data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'icons', 'apple-touch-icon.png')).toString('base64') + '">\n' +
  '<meta name="theme-color" content="#f5f5f7" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Вежбање">\n' +
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">\n' +
  '<style>\n' + kcss + '\n' + src('style.css') + '</style>\n</head>\n<body>\n' + src('body.html') +
  json('app-subjects', subjects.map(x => x.meta)) + json('app-prompt', appPrompt) + json('app-config', { worker: WORKER, online: 'https://alekgj-dev.github.io/feit-vezbanje/Vezbanje.html', repo: 'alekgj-dev/feit-vezbanje' }) + subjects.map(x => json('q-' + x.meta.id, x.qs) + json('f-' + x.meta.id, x.full) + json('i-' + x.meta.id, x.imgs)).join('') +
  kjs + '<script>\n' + read(path.join(ROOT, 'vendor/fflate/fflate.min.js')) + '\n</script>\n<script>\n' + src('validate.js') + '</script>\n<script>\n' + src('merge.js') + '</script>\n<script>\n' + read(path.join(ROOT, 'vendor/qrcode/qrcode.js')) + '\n</script>\n<script>\n' + src('app.js').replace(/^\{\r?\n/, () => '{\n' + src('stage.js') + '\n' + src('edit.js') + '\n' + src('own.js') + '\n' + src('sync.js').replace('__SYNC_WORDS__', () => JSON.stringify(words)) + '\n' + src('share.js') + '\n') + '</script>\n<script>\n' + src('pomodoro.js') + '</script>\n<script>\n' + src('select.js') + '</script>\n<script>\n' + src('pwa.js') + '</script>\n</body>\n</html>\n';
fs.writeFileSync(OUT, html);
console.log(subjects.map(x => x.meta.name + ': ' + x.qs.length).join('\n') + '\n→ ' + path.basename(OUT) + ' (' + (html.length / 1e6).toFixed(1) + ' MB)');
