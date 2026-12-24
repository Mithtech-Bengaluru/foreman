// One program's approvals: read, decide, and the review page. The items are plan.md (from templates/plan.md) and the packs
// that exist per module (G1 note, G2 wireframe, G3 plan). A pack that nobody wrote blocks only when plan.md lists it.
// File format: docs/programs/<slug>/approvals.md and .claude/tasks/<slug>/questions.md. review.mjs and Foreman both use it.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { KIT, readText, exists, git } from './common.mjs';
import { MARK, listed, planNotes } from './plan.mjs';

export const GATES = [['G1', 'G1.md'], ['G2', 'G2.html'], ['G3', 'G3.md']];
export const PLAN = ['PLAN', 'program']; // the gate and module of plan.md in approvals.md
const sha = (f) => crypto.createHash('sha1').update(readText(f)).digest('hex').slice(0, 8);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The approvals of one program in one repo. page(post): post.url and post.header [name, value] for its decide calls,
 *  post.extra joins each call's body, post.file(module) is the address of a G2 wireframe. */
export function program(root, slug) {
  const prog = path.join(root, 'docs', 'programs', slug || '');
  if (!slug || !/^[\w.-]+$/.test(slug) || !exists(prog)) throw new Error(`no docs/programs/${slug || '<slug>'} in ${root}`);
  const approvalsFile = path.join(prog, 'approvals.md');
  const questionsFile = path.join(root, '.claude', 'tasks', slug, 'questions.md');

  const modules = () => (exists(path.join(prog, 'modules')) ? fs.readdirSync(path.join(prog, 'modules')).filter((m) => fs.statSync(path.join(prog, 'modules', m)).isDirectory()).sort() : []);
  const planFile = path.join(prog, 'plan.md');
  const hasPlan = () => MARK.test(readText(planFile));
  const fileOf = (g, m) => (g === PLAN[0] ? (m === PLAN[1] && hasPlan() ? planFile : null) : modules().includes(m) && GATES.some(([x]) => x === g) ? path.join(prog, 'modules', m, GATES.find(([x]) => x === g)[1]) : null);
  /** Every item to approve that exists: [gate, module]. */
  const items = () => [...(hasPlan() ? [PLAN] : []), ...modules().flatMap((m) => GATES.filter(([, f]) => exists(path.join(prog, 'modules', m, f))).map(([g]) => [g, m]))];
  // the packs of this module that exist and come before this one
  const before = (g, m) => GATES.slice(0, GATES.findIndex(([x]) => x === g)).filter(([, f]) => exists(path.join(prog, 'modules', m, f))).map(([x]) => x);
  function decisions() {
    const out = {};
    for (const l of readText(approvalsFile).split('\n')) {
      const c = l.split('|').map((s) => s.trim());
      if (c.length >= 7 && /^(G\d|PLAN)$/.test(c[1])) out[`${c[1]}/${c[2]}`] = { decision: c[4], date: c[5], item: c[3] };
    }
    return out;
  }
  function md(src) {
    const out = []; let inCode = null, buf = [], table = [];
    const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    const flushTable = () => { if (!table.length) return; const rows = table.filter((r) => !/^\|?\s*:?-{3,}/.test(r)); out.push('<table>' + rows.map((r, i) => '<tr>' + r.replace(/^\||\|$/g, '').split('|').map((c) => `<${i ? 'td' : 'th'}>${inline(c.trim())}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>'); table = []; };
    for (const line of src.split('\n')) {
      if (inCode !== null) { if (/^```/.test(line)) { out.push(inCode === 'mermaid' ? `<pre class="mermaid">${esc(buf.join('\n'))}</pre>` : `<pre>${esc(buf.join('\n'))}</pre>`); inCode = null; buf = []; } else buf.push(line); continue; }
      const fence = line.match(/^```(\w*)/); if (fence) { flushTable(); inCode = fence[1]; continue; }
      if (/^\s*\|/.test(line)) { table.push(line.trim()); continue; } flushTable();
      const h = line.match(/^(#{1,4})\s+(.*)/); if (h) { out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`); continue; }
      if (/^\s*[-*]\s+/.test(line)) { out.push(`<li>${inline(line.replace(/^\s*[-*]\s+/, ''))}</li>`); continue; }
      if (/^<!--/.test(line.trim())) continue;
      if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    }
    flushTable();
    return out.join('\n');
  }

  function page(post = { url: '/api/decide', header: ['x-review', '1'] }) {
    const d = decisions();
    let body = `<h1>Review: ${esc(slug)}</h1><p class="muted">Read the packs, then approve everything at the bottom, or gate by gate. Decisions go to approvals.md; comments to questions.md. No tokens are used.</p>`;
    const notes = planNotes(prog);
    if (notes.length) body += `<div class="item"><h3>Worth a look</h3>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</div>`;
    const shown = {}, seen = (g, m, f) => (shown[`${g}/${m}`] = sha(f)); // what this page shows, sent back with the decision
    const item = (g, m, f, prev, content) => {
      const dec = d[`${g}/${m}`], changed = dec && dec.item && !dec.item.includes(sha(f));
      const state = dec ? `${dec.decision} ${dec.date}${changed ? ' — file changed since then' : ''}` : 'pending';
      return `<div class="item"><h3>${g === PLAN[0] ? 'Plan' : g} <span class="state ${dec?.decision === 'Approved' && !changed ? 'ok' : ''}">${esc(state)}</span></h3>${content}
          <form data-gate="${g}" data-module="${esc(m)}" data-sha="${esc(shown[`${g}/${m}`])}"><textarea name="text" placeholder="Comment (optional for approve)"></textarea>
          <button name="d" value="Approved" ${prev ? '' : 'disabled title="Approve the previous gate first"'}>Approve</button>
          <button name="d" value="Comment">Comment</button></form></div>`;
    };
    if (hasPlan()) seen(...PLAN, planFile);
    if (hasPlan()) body += item(...PLAN, planFile, true, `<div class="md">${md(readText(planFile).replace(/<!--[\s\S]*?-->/g, ''))}</div>`);
    for (const m of modules()) {
      body += `<section><h2>Module: ${esc(m)}</h2>`;
      for (const [g, file] of GATES) {
        const f = path.join(prog, 'modules', m, file);
        if (!exists(f)) { const due = listed(readText(planFile)).includes(`${m}/${file}`) && hasPlan(); body += `<div class="item missing"><h3>${g}</h3><p class="muted">${due ? `${file} is listed in the plan and not written yet.` : `No ${file}.`}</p></div>`; continue; }
        seen(g, m, f);
        const content = file.endsWith('.html') ? `<iframe src="${esc(post.file ? post.file(m) : `/file/${encodeURIComponent(m)}/${file}`)}" sandbox=""></iframe>` : `<div class="md">${md(readText(f))}</div>`;
        body += item(g, m, f, before(g, m).every((x) => d[`${x}/${m}`]?.decision === 'Approved'), content);
      }
      body += '</section>';
    }
    if (!items().length) body += '<p>Nothing to approve yet (expected docs/programs/&lt;slug&gt;/plan.md from the kit template, or a pack in modules/&lt;module&gt;/).</p>';
    const open = pending();
    if (items().length || open.missing.length) body += open.missing.length ? `<p class="muted">Approve everything is available when every file the plan lists is written. Missing: ${esc(open.missing.join(', '))}.</p>`
      : open.list.length ? `<form data-gate="ALL" data-module="*" data-sha="${esc(open.list.map(([g, m]) => `${g}/${m}@${shown[`${g}/${m}`]}`).join(','))}"><textarea name="text" placeholder="Comment (optional)"></textarea><button name="d" value="Approved">Approve everything (${open.list.length})</button></form>` : '<p class="state ok">Everything is approved.</p>';
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Gate review</title>
  <style>:root{--bg:#fafafa;--fg:#1d1d1d;--muted:#666;--line:#ccc;--card:#fff;--ok:#1a7f37}
  @media (prefers-color-scheme: dark){:root{--bg:#161616;--fg:#e8e8e8;--muted:#9a9a9a;--line:#3a3a3a;--card:#1f1f1f;--ok:#4ac26b}}
  body{font:15px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--fg);max-width:1100px;margin:0 auto;padding:16px}
  section{border-top:2px solid var(--line);margin-top:24px}.item{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:12px;margin:12px 0}
  .muted{color:var(--muted)}.state{font-size:13px;color:var(--muted);font-weight:normal}.state.ok{color:var(--ok)}
  table{border-collapse:collapse;margin:8px 0;max-width:100%;display:block;overflow-x:auto}td,th{border:1px solid var(--line);padding:4px 8px;text-align:left}
  iframe{width:100%;height:520px;border:1px solid var(--line);background:#fff}textarea{width:100%;min-height:48px;box-sizing:border-box}
  pre{overflow-x:auto}button{margin:6px 6px 0 0;padding:6px 14px}</style>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js"></script></head><body>${body}
  <script>try{mermaid.initialize({startOnLoad:true,theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'neutral'})}catch(e){}
  document.querySelectorAll('form').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const d=e.submitter.value;
  const r=await fetch(${JSON.stringify(post.url)},{method:'POST',headers:{'content-type':'application/json',${JSON.stringify(post.header[0])}:${JSON.stringify(post.header[1])}},body:JSON.stringify({...${JSON.stringify(post.extra || {})},gate:f.dataset.gate,module:f.dataset.module,sha:f.dataset.sha,decision:d,text:f.text.value})});
  if(!r.ok)alert(await r.text());location.reload()}))</script></body></html>`;
  }

  // `list`: items that need approval (new, or changed since). `missing`: packs the plan lists, packs that were approved and
  // are gone, or a module with no pack at all. `absent`: packs a module does not have; that is fine when it needs none, so it is only shown.
  function pending() {
    const d = decisions(), list = items().filter(([g, m]) => { const dec = d[`${g}/${m}`]; return dec?.decision !== 'Approved' || !dec.item.includes(sha(fileOf(g, m))); });
    const there = (x) => exists(path.join(prog, 'modules', ...x.split('/')));
    const gone = Object.keys(d).filter((k) => d[k].decision === 'Approved').map((k) => k.split('/')).filter(([g, m]) => modules().includes(m) && GATES.some(([x]) => x === g)).map(([g, m]) => `${m}/${GATES.find(([x]) => x === g)[1]}`);
    const due = [...new Set([...(hasPlan() ? listed(readText(planFile)) : []), ...gone])].filter((x) => !there(x));
    const none = modules().flatMap((m) => GATES.map(([, f]) => `${m}/${f}`).filter((x) => !there(x) && !due.includes(x)));
    const empty = hasPlan() ? [] : modules().filter((m) => GATES.every(([, f]) => !there(`${m}/${f}`)) && !due.some((x) => x.startsWith(`${m}/`)));
    return { list, missing: [...due, ...empty.map((m) => `${m}/G1.md`)], absent: none.filter((x) => !empty.includes(x.split('/')[0])) };
  }

  // sha: the version that the page showed. The two servers always pass it, so a file changed since then is not approved unseen.
  const STALE = 'the file changed after this page was shown; reload the page and read it again';
  function decide({ gate, module, decision, text, sha: was }) {
    if (gate === 'ALL') {
      const p = pending();
      if (decision !== 'Approved' || p.missing.length || !p.list.length) throw new Error(p.missing.length ? `not written yet: ${p.missing.join(', ')}` : 'nothing to approve');
      if (was !== undefined && was !== p.list.map(([g, m]) => `${g}/${m}@${sha(fileOf(g, m))}`).join(',')) throw new Error(STALE);
      p.list.forEach(([g, m], i) => decide({ gate: g, module: m, decision, text: i ? '' : text }));
      return;
    }
    const f = fileOf(gate, module), name = f && path.basename(f);
    if (!f || !['Approved', 'Comment'].includes(decision)) throw new Error('bad request');
    if (!exists(f)) throw new Error(`${name} does not exist`);
    if (decision === 'Approved' && was !== undefined && was !== sha(f)) throw new Error(STALE);
    const d = decisions(), first = gate === PLAN[0] ? null : before(gate, module).find((g) => d[`${g}/${module}`]?.decision !== 'Approved');
    if (decision === 'Approved' && first) throw new Error(`approve ${first} for ${module} first`);
    const hash = git(root, 'rev-parse', '--short', 'HEAD').out || 'uncommitted';
    if (!exists(approvalsFile)) fs.writeFileSync(approvalsFile, readText(path.join(KIT, 'templates', 'approvals.md')).replace('{{slug}}', slug));
    const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const clean = String(text || '').replace(/[\r\n|]+/g, ' ').slice(0, 500);
    if (decision === 'Approved') fs.appendFileSync(approvalsFile, `| ${gate} | ${module} | ${name}@${sha(f)} | Approved | ${date} | ${hash} |\n`);
    if (clean) {
      fs.mkdirSync(path.dirname(questionsFile), { recursive: true });
      fs.appendFileSync(questionsFile, `- [review][${gate}][${module}] ${clean} (${date})\n`);
    }
  }

  const file = (m) => { const f = path.join(prog, 'modules', m, 'G2.html'); return modules().includes(m) && exists(f) ? readText(f) : null; };
  return { prog, modules, items, notes: () => planNotes(prog), decisions, pending, decide, page, file };
}
