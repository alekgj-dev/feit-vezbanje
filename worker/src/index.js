// Cloudflare Worker for Вежбање (Phase 6). Deployed by the repo owner, see worker/README.md.
//   POST   /sync/<key>        body { parts: {part: value} (only the changed ones), have: {part: hash} }
//                             merges the parts into the stored ones and answers { parts: {part: value} the device lacks, all: {part: hash} }
//                             ?join=1: 404 if nothing is stored under the key
//   DELETE /sync/<key>        forget a sync code („Нов код“)
//   POST   /share             open a pull request: a new subject, or fixes from the editor
// <key> is a slow hash of the sync code made on the device; the code itself never reaches the Worker.
// Storage: D1 (free: 100k row writes a day), one row per part, written only when it changed.
import MERGE from '../../src/merge.js';
import VALIDATE from '../../src/validate.js';

const MAX_SYNC = 8e6;     // bytes per sync code, all parts together
const MAX_PART = 1.9e6;   // D1 row limit is 2 MB
const MAX_SHARE = 10e6;   // bytes per pull request
const KEY_RX = /^[0-9a-f]{64}$/;

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
const fail = (status, msg) => json({ error: msg }, status);
const bad = (status, msg) => Object.assign(new Error(msg), { status });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url), ip = req.headers.get('CF-Connecting-IP') || 'local';
    try {
      const m = url.pathname.match(/^\/sync\/([^/]+)$/);
      if (m) {
        if (!KEY_RX.test(m[1])) return fail(400, 'неважечки клуч');
        if (env.RL && !(await env.RL.limit({ key: ip })).success) return fail(429, 'Премногу барања, обиди се за една минута.');
        if (req.method === 'DELETE') { await env.DB.prepare('DELETE FROM part WHERE k = ?').bind(m[1]).run(); return json({ ok: true }); }
        if (req.method === 'POST') return await sync(req, env, m[1], url.searchParams.has('join'));
      }
      if (url.pathname === '/share' && req.method === 'POST') {
        if (!await shareLimit(env, ip)) return fail(429, 'Најмногу 5 испраќања на час. Обиди се подоцна.');
        return await share(req, env);
      }
      if (url.pathname === '/') return json({ ok: true, app: 'vezbanje', github: !!(env.GITHUB_TOKEN && env.REPO) });
      return fail(404, 'нема такво нешто');
    } catch (e) {
      return fail(e.status || 500, e.message || String(e));
    }
  }
};

async function shareLimit(env, ip) {
  const now = Date.now();
  await env.DB.prepare('DELETE FROM hits WHERE t < ?').bind(now - 864e5).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE ip = ? AND t > ?').bind(ip, now - 36e5).first();
  if ((r && r.n) >= 5) return false;
  await env.DB.prepare('INSERT INTO hits (ip, t) VALUES (?, ?)').bind(ip, now).run();
  return true;
}

async function body(req, max) {
  const len = +(req.headers.get('Content-Length') || 0);
  if (len > max) throw bad(413, 'Премногу големо (' + Math.round(len / 1e6) + ' MB).');
  const t = await req.text();
  if (t.length > max) throw bad(413, 'Премногу големо.');
  try { return JSON.parse(t); } catch (e) { throw bad(400, 'невалиден JSON'); }
}

async function sync(req, env, key, join) {
  const b = await body(req, MAX_SYNC), sent = b && typeof b.parts === 'object' && b.parts ? b.parts : {}, have = b && typeof b.have === 'object' && b.have ? b.have : {};
  const rows = (await env.DB.prepare('SELECT p, v FROM part WHERE k = ?').bind(key).all()).results || [];
  if (join && !rows.length) return fail(404, 'Нема таков код. Провери дали е точно препишан.');
  const old = {};
  for (const r of rows) old[r.p] = r.v;
  const text = {}, writes = [];
  for (const p of new Set([...Object.keys(old), ...Object.keys(sent)])) {
    if (!(p in sent)) { text[p] = old[p]; continue; }
    if (!/^(it:|sj:)[\w:.\-]{1,200}$|^(pd|dv)$/.test(p)) throw bad(400, 'неважечки дел ' + p.slice(0, 40));
    const one = d => MERGE.split(d)[p];
    const v = old[p] === undefined ? one(MERGE.merge({}, MERGE.join({ [p]: sent[p] }))) : one(MERGE.merge(MERGE.join({ [p]: JSON.parse(old[p]) }), MERGE.join({ [p]: sent[p] })));
    const t = JSON.stringify(v === undefined ? null : v);
    if (t.length > MAX_PART) throw bad(413, 'Еден дел е над 2 MB (' + p.replace(/^it:/, '') + '), најчесто голема слика. Смали ја.');
    text[p] = t;
    if (t !== old[p]) writes.push(env.DB.prepare('INSERT INTO part (k, p, v) VALUES (?, ?, ?) ON CONFLICT (k, p) DO UPDATE SET v = excluded.v').bind(key, p, t));
  }
  if (Object.values(text).reduce((a, t) => a + t.length, 0) > MAX_SYNC) throw bad(413, 'Синхронизираните податоци се над 8 MB (најчесто слики во твоите предмети).');
  if (writes.length) await env.DB.batch(writes);
  const out = { parts: {}, all: {} };
  for (const [p, t] of Object.entries(text)) { const h = MERGE.hash(t); out.all[p] = h; if (have[p] !== h) out.parts[p] = JSON.parse(t); }
  return json(out);
}

/* ---------- pull requests ---------- */
// share body: { kind: 'subject', files: { 'subject.json': text, 'questions/01.json': text, 'img/a.webp': {b64} , 'sheet.json'?: text }, name?, model?, note? }
//          or { kind: 'edits', pack: { fmt, subject, changed, new, deleted, img }, name?, model?, note? }
async function share(req, env) {
  if (!env.GITHUB_TOKEN || !env.REPO) return fail(503, 'Worker-от нема GitHub токен.');
  const b = await body(req, MAX_SHARE);
  const gh = github(env);
  const base = await gh.base();
  const tree = await gh.tree(base.tree);
  const dirs = await subjectDirs(gh, tree);
  const who = clean(b.name, 60), model = clean(b.model, 60), note = clean(b.note, 1000);
  let files, title, summary, branch;
  if (b.kind === 'subject') ({ files, title, summary, branch } = await newSubject(b.files, dirs));
  else if (b.kind === 'edits') ({ files, title, summary, branch } = await edits(gh, tree, b.pack, dirs));
  else return fail(400, 'непознат вид');
  const desc = [summary, '', who ? '**Од:** ' + who : '**Од:** анонимно', model ? '**Модел:** ' + model : '', note ? '**Белешка:** ' + note : '', '', '_Испратено од апликацијата Вежбање. Проверено со `src/validate.js` на Worker-от; пред спојување пушти `node build.mjs`._'].filter(x => x !== '').join('\n');
  const pr = await gh.pr(base, branch, title, desc, files, 'Вежбање: ' + title + (who ? '\n\nОд: ' + who : ''));
  return json({ ok: true, url: pr.html_url, number: pr.number });
}

// write a question file the way it was written (indent, final newline, line endings), so the PR shows only the real change
function like(old, v) {
  if (old === undefined) return JSON.stringify(v, null, 1) + '\n';
  const m = old.match(/^﻿?\[\r?\n(\t| +)/), ind = m ? (m[1] === '\t' ? '\t' : m[1].length) : old.includes('\n') ? 1 : 0;
  let t = JSON.stringify(v, null, ind);
  if (old.includes('\r\n')) t = t.replace(/\n/g, '\r\n');
  return t + (old.endsWith('\r\n') ? '\r\n' : old.endsWith('\n') ? '\n' : '');
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

// id → folder name, from subjects/*/subject.json in the repo
async function subjectDirs(gh, tree) {
  const out = {};
  for (const e of tree.filter(e => /^subjects\/[^/_][^/]*\/subject\.json$/.test(e.path))) {
    try { const s = JSON.parse(await gh.blobText(e.sha)); if (s.id) out[s.id] = e.path.split('/')[1]; } catch (x) { }
  }
  return out;
}

async function newSubject(files, dirs) {
  if (!files || typeof files !== 'object' || typeof files['subject.json'] !== 'string') throw bad(400, 'нема subject.json');
  const qf = [], imgs = [], out = {};
  for (const [p, v] of Object.entries(files)) {
    if (p === 'subject.json' || p === 'sheet.json') { if (typeof v !== 'string') throw bad(400, p); out[p] = v; continue; }
    if (/^questions\/[\w.-]+\.json$/.test(p) && typeof v === 'string') { qf.push({ name: p.slice(10), text: v }); out[p] = v; continue; }
    const im = p.match(/^img\/([\w.-]+)$/);
    if (im && v && typeof v.b64 === 'string' && VALIDATE.IMG_EXT[im[1].split('.').pop().toLowerCase()]) { imgs.push({ name: im[1], size: Math.floor(v.b64.length * 3 / 4) }); out[p] = v; continue; }
    throw bad(400, 'датотека што не се очекува: ' + p);
  }
  let sid = ''; try { sid = String(JSON.parse(files['subject.json']).id || ''); } catch (e) { }
  const r = VALIDATE.validateSubject({ dir: 'subjects/' + (/^[a-z0-9-]{1,16}$/.test(sid) ? sid : 'нов'), subject: files['subject.json'], files: qf, sheet: files['sheet.json'], imgs, taken: new Set(Object.keys(dirs)) });
  if (r.errors.length) throw bad(422, 'Проверката не помина:\n' + r.errors.slice(0, 20).join('\n'));
  const id = r.meta.id, prefixed = {};
  for (const [p, v] of Object.entries(out)) prefixed['subjects/' + id + '/' + p] = v;
  return { files: prefixed, branch: 'predmet/' + id + '-' + Date.now().toString(36), title: 'Нов предмет: ' + r.meta.name,
    summary: '**' + r.meta.name + '** (`' + id + '`): ' + r.qs.length + ' ставки во ' + r.meta.sections.length + ' дела, ' + imgs.length + (imgs.length === 1 ? ' слика.' : ' слики.') + (r.warns.length ? '\n\nПредупредувања:\n' + r.warns.slice(0, 20).map(w => '- ' + w).join('\n') : '') };
}

async function edits(gh, tree, pack, dirs) {
  if (!pack || pack.fmt !== 1 || !dirs[pack.subject]) throw bad(400, 'непознат предмет');
  const dir = 'subjects/' + dirs[pack.subject] + '/', files = {}, data = {};
  const qfiles = tree.filter(e => e.path.startsWith(dir + 'questions/') && e.path.endsWith('.json') && e.type === 'blob');
  const orig = {};
  for (const e of qfiles) { orig[e.path] = await gh.blobText(e.sha); data[e.path] = JSON.parse(orig[e.path].replace(/^﻿/, '')); }
  const changed = new Map(([].concat(pack.changed || [])).filter(q => q && Number.isInteger(q.n)).map(q => [q.n, q]));
  const deleted = new Set([].concat(pack.deleted || []).filter(Number.isInteger));
  const touched = new Set(), found = new Set();
  for (const [p, arr] of Object.entries(data)) {
    if (!Array.isArray(arr)) continue;
    const next = [];
    for (const q of arr) {
      if (deleted.has(q.n)) { touched.add(p); found.add(q.n); continue; }
      if (changed.has(q.n)) { next.push(changed.get(q.n)); touched.add(p); found.add(q.n); continue; }
      next.push(q);
    }
    data[p] = next;
  }
  const nw = [].concat(pack.new || []).filter(q => q && Number.isInteger(q.n));
  if (nw.length) { const p = dir + 'questions/zz-novi.json'; data[p] = (data[p] || []).concat(nw); touched.add(p); }
  for (const p of touched) files[p] = like(orig[p], data[p]);
  const imgs = [];
  for (const [name, url] of Object.entries(pack.img || {})) {
    const m = /^data:image\/(webp|png|jpeg);base64,(.+)$/.exec(String(url));
    if (!m || !/^[\w.-]+$/.test(name)) continue;
    files[dir + 'img/' + name] = { b64: m[2] }; imgs.push({ name, size: m[2].length * 3 / 4 });
  }
  if (!Object.keys(files).length) throw bad(400, 'нема промени');
  // the whole subject must still pass the build checks
  const subjText = await gh.blobText(tree.find(e => e.path === dir + 'subject.json').sha);
  const sheet = tree.find(e => e.path === dir + 'sheet.json');
  const allImgs = tree.filter(e => e.path.startsWith(dir + 'img/')).map(e => ({ name: e.path.slice(dir.length + 4), size: e.size || 0 })).concat(imgs);
  const r = VALIDATE.validateSubject({ dir: dir.slice(0, -1), subject: subjText, files: Object.entries(data).map(([p, a]) => ({ name: p.slice(dir.length + 10), text: JSON.stringify(a) })), sheet: sheet ? await gh.blobText(sheet.sha) : undefined, imgs: allImgs });
  if (r.errors.length) throw bad(422, 'Проверката не помина:\n' + r.errors.slice(0, 20).join('\n'));
  const name = (() => { try { return JSON.parse(subjText).name; } catch (e) { return pack.subject; } })();
  const lost = [...changed.keys(), ...deleted].filter(n => !found.has(n));
  return { files, branch: 'popravki/' + pack.subject + '-' + Date.now().toString(36), title: 'Поправки: ' + name,
    summary: '**' + name + '**: ' + changed.size + ' сменети, ' + nw.length + ' нови, ' + deleted.size + ' избришани' + (changed.size ? ' (' + [...changed.keys()].join(', ') + ')' : '') + '.' + (lost.length ? '\n\nНе се најдени во репото (веројатно веќе сменети): ' + lost.join(', ') : '') };
}

function github(env) {
  const api = 'https://api.github.com/repos/' + env.REPO;
  async function call(path, opt = {}) {
    const r = await fetch(api + path, { ...opt, headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'vezbanje-worker', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (!r.ok) throw bad(502, 'GitHub ' + r.status + ' на ' + path.split('?')[0] + ': ' + (await r.text()).slice(0, 200));
    return r.json();
  }
  const post = (p, b) => call(p, { method: 'POST', body: JSON.stringify(b) });
  const dec = new TextDecoder();
  return {
    async base() { const repo = await call(''), ref = await call('/git/ref/heads/' + repo.default_branch), c = await call('/git/commits/' + ref.object.sha); return { branch: repo.default_branch, sha: ref.object.sha, tree: c.tree.sha }; },
    async tree(sha) { return (await call('/git/trees/' + sha + '?recursive=1')).tree; },
    async blobText(sha) { const b = await call('/git/blobs/' + sha); const bin = atob(b.content.replace(/\n/g, '')); return dec.decode(Uint8Array.from(bin, c => c.charCodeAt(0))); },
    async pr(base, branch, title, desc, files, msg) {
      const items = [];
      for (const [path, v] of Object.entries(files)) {
        const blob = await post('/git/blobs', typeof v === 'string' ? { content: v, encoding: 'utf-8' } : { content: v.b64, encoding: 'base64' });
        items.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const tree = await post('/git/trees', { base_tree: base.tree, tree: items });
      const commit = await post('/git/commits', { message: msg, tree: tree.sha, parents: [base.sha] });
      await post('/git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha });
      return post('/pulls', { title, head: branch, base: base.branch, body: desc });
    }
  };
}
